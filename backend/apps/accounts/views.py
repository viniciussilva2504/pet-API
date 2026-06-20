from django.contrib.auth import get_user_model
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import RegisterSerializer, UserSerializer, GroomerCreateSerializer, GroomerListSerializer

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class GroomerManagementView(APIView):
    """Manager-only: list and create groomer accounts."""

    def _check_manager(self, request):
        if not (request.user.is_authenticated and request.user.is_staff):
            return Response({'detail': 'Apenas gestores podem gerir groomers.'}, status=403)
        return None

    def get(self, request, pk=None):
        err = self._check_manager(request)
        if err:
            return err
        if pk:
            try:
                user = User.objects.get(pk=pk, is_staff=False)
            except User.DoesNotExist:
                return Response({'detail': 'Groomer não encontrado.'}, status=404)
            return Response(GroomerListSerializer(user).data)
        groomers = User.objects.filter(is_staff=False, is_active=True).order_by('first_name', 'username')
        return Response(GroomerListSerializer(groomers, many=True).data)

    def post(self, request):
        err = self._check_manager(request)
        if err:
            return err
        serializer = GroomerCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(GroomerListSerializer(user).data, status=status.HTTP_201_CREATED)

    def patch(self, request, pk=None):
        err = self._check_manager(request)
        if err:
            return err
        try:
            user = User.objects.get(pk=pk, is_staff=False)
        except User.DoesNotExist:
            return Response({'detail': 'Groomer não encontrado.'}, status=404)
        # Allow toggling is_active
        if 'is_active' in request.data:
            user.is_active = request.data['is_active']
            user.save()
        return Response(GroomerListSerializer(user).data)
