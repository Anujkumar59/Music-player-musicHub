from django.conf import settings
from django.conf.urls.static import static
from django.urls import path, include
from myapp.views import home, spotify_token
from myapp.views import spotify_songs,spotify_search

urlpatterns = [
    path('api/', include('myapp.urls')),
    path('', home, name='home'),
    path('spotify-token/', spotify_token),
    path("spotify-songs/", spotify_songs),
    path("spotify-search/",spotify_search),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)