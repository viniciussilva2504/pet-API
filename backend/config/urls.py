from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('apps.accounts.urls')),
    path('api/', include('apps.groomer.urls')),
    path('api/', include('apps.groomingtime.urls')),
]
