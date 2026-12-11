import os
from datetime import timedelta
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {'1', 'true', 'yes', 'on'}


def _env_list(name: str, default: list[str]) -> list[str]:
    raw = os.getenv(name)
    if not raw:
        return default
    return [item.strip() for item in raw.split(',') if item.strip()]


def _build_database_config(base_dir: Path) -> dict:
    """Resolve PostgreSQL (cloud DATABASE_URL or discrete vars) with SQLite local fallback."""
    conn_max_age = int(os.getenv('DB_CONN_MAX_AGE', '600'))
    database_url = os.getenv('DATABASE_URL', '').strip()

    if database_url:
        config = dj_database_url.parse(
            database_url,
            conn_max_age=conn_max_age,
            conn_health_checks=True,
        )
        host = (config.get('HOST') or '').lower()
        ssl_env = os.getenv('DB_SSL_REQUIRE')
        require_ssl = _env_bool('DB_SSL_REQUIRE', default=host not in {'', 'localhost', '127.0.0.1'})
        options = config.setdefault('OPTIONS', {})
        if require_ssl and 'sslmode' not in options:
            options['sslmode'] = 'require'
        elif ssl_env is not None and not require_ssl:
            options.pop('sslmode', None)
        if _env_bool('DB_DISABLE_SERVER_SIDE_CURSORS', default=False):
            config['DISABLE_SERVER_SIDE_CURSORS'] = True
        return {'default': config}

    pg_name = os.getenv('POSTGRES_DB') or os.getenv('DB_NAME')
    if pg_name:
        pg_host = os.getenv('POSTGRES_HOST') or os.getenv('DB_HOST', 'localhost')
        sslmode = os.getenv('DB_SSLMODE') or ('require' if _env_bool('DB_SSL_REQUIRE', default=False) else '')
        config = {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': pg_name,
            'USER': os.getenv('POSTGRES_USER') or os.getenv('DB_USER', 'postgres'),
            'PASSWORD': os.getenv('POSTGRES_PASSWORD') or os.getenv('DB_PASSWORD', ''),
            'HOST': pg_host,
            'PORT': os.getenv('POSTGRES_PORT') or os.getenv('DB_PORT', '5432'),
            'CONN_MAX_AGE': conn_max_age,
            'CONN_HEALTH_CHECKS': True,
        }
        if sslmode:
            config['OPTIONS'] = {'sslmode': sslmode}
        if _env_bool('DB_DISABLE_SERVER_SIDE_CURSORS', default=False):
            config['DISABLE_SERVER_SIDE_CURSORS'] = True
        return {'default': config}

    return {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': base_dir / 'db.sqlite3',
        }
    }


SECRET_KEY = os.getenv(
    'DJANGO_SECRET_KEY',
    'django-insecure-2n(qw*1*$@+0rea$v3_m4@eshzi3mga7*t6@0^!emt8)15@^23',
)

DEBUG = _env_bool('DJANGO_DEBUG', default=True)

ALLOWED_HOSTS = _env_list('DJANGO_ALLOWED_HOSTS', ['localhost', '127.0.0.1'])

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'accounts',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

DATABASES = _build_database_config(BASE_DIR)

AUTH_USER_MODEL = 'accounts.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=30),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

CORS_ALLOWED_ORIGINS = _env_list(
    'CORS_ALLOWED_ORIGINS',
    [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
    ],
)

CSRF_TRUSTED_ORIGINS = _env_list('CSRF_TRUSTED_ORIGINS', [])
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

MAILERS = {
    'default': {
        'BACKEND': 'django.core.mail.backends.console.EmailBackend',
    },
}
