import os
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from config.settings import _build_database_config

User = get_user_model()


class DatabaseConfigTests(SimpleTestCase):
    def test_database_url_parses_cloud_postgres_with_ssl(self):
        env = {
            'DATABASE_URL': 'postgresql://user:pass@db.example.neon.tech:5432/neondb',
        }
        with patch.dict(os.environ, env, clear=True):
            cfg = _build_database_config(Path('.'))['default']

        self.assertEqual(cfg['ENGINE'], 'django.db.backends.postgresql')
        self.assertEqual(cfg['NAME'], 'neondb')
        self.assertEqual(cfg['HOST'], 'db.example.neon.tech')
        self.assertEqual(cfg['OPTIONS'].get('sslmode'), 'require')

    def test_discrete_postgres_env_vars_configure_postgresql(self):
        env = {
            'POSTGRES_DB': 'auth_app',
            'POSTGRES_USER': 'postgres',
            'POSTGRES_PASSWORD': 'secret',
            'POSTGRES_HOST': 'localhost',
            'POSTGRES_PORT': '5432',
        }
        with patch.dict(os.environ, env, clear=True):
            cfg = _build_database_config(Path('.'))['default']

        self.assertEqual(cfg['ENGINE'], 'django.db.backends.postgresql')
        self.assertEqual(cfg['NAME'], 'auth_app')
        self.assertEqual(cfg['USER'], 'postgres')
        self.assertEqual(cfg['PORT'], '5432')

    def test_defaults_to_sqlite_when_no_postgres_env_is_set(self):
        with patch.dict(os.environ, {}, clear=True):
            cfg = _build_database_config(Path('/tmp/app'))['default']

        self.assertEqual(cfg['ENGINE'], 'django.db.backends.sqlite3')



class AuthApiTests(APITestCase):
    def setUp(self):
        self.signup_url = reverse('auth-signup')
        self.login_url = reverse('auth-login')
        self.logout_url = reverse('auth-logout')
        self.me_url = reverse('auth-me')
        self.refresh_url = reverse('token-refresh')
        self.health_url = reverse('api-health')
        self.valid_password = 'StrongPassword!2026'

    def test_signup_creates_user_and_returns_tokens(self):
        payload = {
            'full_name': 'Ada Lovelace',
            'email': 'Ada@Example.com',
            'password': self.valid_password,
            'confirm_password': self.valid_password,
        }
        response = self.client.post(self.signup_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['user']['email'], 'ada@example.com')
        self.assertEqual(response.data['user']['full_name'], 'Ada Lovelace')
        self.assertIn('access', response.data['tokens'])
        self.assertIn('refresh', response.data['tokens'])
        self.assertTrue(User.objects.filter(email='ada@example.com').exists())

    def test_signup_rejects_duplicate_email_case_insensitively(self):
        User.objects.create_user(
            email='ada@example.com',
            full_name='Ada Lovelace',
            password=self.valid_password,
        )
        payload = {
            'full_name': 'Ada Two',
            'email': 'ADA@EXAMPLE.COM',
            'password': self.valid_password,
            'confirm_password': self.valid_password,
        }
        response = self.client.post(self.signup_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_signup_rejects_mismatched_passwords(self):
        payload = {
            'full_name': 'Ada Lovelace',
            'email': 'ada@example.com',
            'password': self.valid_password,
            'confirm_password': 'DifferentPassword!2026',
        }
        response = self.client.post(self.signup_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', response.data)

    def test_login_returns_tokens_and_allows_me_access(self):
        User.objects.create_user(
            email='grace@example.com',
            full_name='Grace Hopper',
            password=self.valid_password,
        )
        login_response = self.client.post(
            self.login_url,
            {'email': 'Grace@Example.com', 'password': self.valid_password},
            format='json',
        )

        self.assertEqual(login_response.status_code, status.HTTP_200_OK)
        access_token = login_response.data['tokens']['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        me_response = self.client.get(self.me_url)

        self.assertEqual(me_response.status_code, status.HTTP_200_OK)
        self.assertEqual(me_response.data['user']['email'], 'grace@example.com')
        self.assertEqual(me_response.data['user']['full_name'], 'Grace Hopper')

    def test_login_rejects_invalid_credentials(self):
        User.objects.create_user(
            email='grace@example.com',
            full_name='Grace Hopper',
            password=self.valid_password,
        )
        response = self.client.post(
            self.login_url,
            {'email': 'grace@example.com', 'password': 'WrongPassword!123'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('non_field_errors', response.data)

    def test_me_requires_authentication(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_blacklists_refresh_token(self):
        signup_res = self.client.post(
            self.signup_url,
            {
                'full_name': 'Alan Turing',
                'email': 'alan@example.com',
                'password': self.valid_password,
                'confirm_password': self.valid_password,
            },
            format='json',
        )
        access_token = signup_res.data['tokens']['access']
        refresh_token = signup_res.data['tokens']['refresh']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        logout_res = self.client.post(
            self.logout_url,
            {'refresh': refresh_token},
            format='json',
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        refresh_res = self.client.post(
            self.refresh_url,
            {'refresh': refresh_token},
            format='json',
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_health_endpoint_reports_database_status(self):
        response = self.client.get(self.health_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'ok')
        self.assertIn('database', response.data)
