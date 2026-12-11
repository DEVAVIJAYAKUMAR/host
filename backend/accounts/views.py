from django.db import connection
from django.db.utils import OperationalError
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import LoginSerializer, LogoutSerializer, SignupSerializer, UserSerializer


def _build_auth_payload(user) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        'user': UserSerializer(user).data,
        'tokens': {
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        },
    }


class SignupView(APIView):
    """Registers a new user and issues JWT access/refresh tokens."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])
        return Response(_build_auth_payload(user), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Authenticates an existing user and issues JWT access/refresh tokens."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])
        return Response(_build_auth_payload(user), status=status.HTTP_200_OK)


class LogoutView(APIView):
    """Revokes the supplied refresh token."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)


class MeView(APIView):
    """Returns the currently authenticated user's profile."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({'user': UserSerializer(request.user).data}, status=status.HTTP_200_OK)


class HealthView(APIView):
    """Reports API and active database connectivity status."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        engine = connection.settings_dict.get('ENGINE', '')
        backend_name = 'postgresql' if 'postgresql' in engine else engine.rsplit('.', 1)[-1]
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1')
                cursor.fetchone()
            return Response({'status': 'ok', 'database': backend_name}, status=status.HTTP_200_OK)
        except OperationalError:
            return Response(
                {'status': 'error', 'database': backend_name},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
