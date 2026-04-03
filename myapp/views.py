from django.shortcuts import render
from rest_framework import viewsets
from .models import Song, Playlist
from .serializers import SongSerializer, PlaylistSerializer
import os


def home(request):
    return render(request, "index.html")





class SongViewSet(viewsets.ModelViewSet):
    serializer_class = SongSerializer

    def get_queryset(self):
        songs = Song.objects.all()
        valid_songs = []

        for song in songs:
            try:
                if song.file and os.path.exists(song.file.path):
                    valid_songs.append(song)
                else:
                    print("Deleting broken song:", song.title)
                    song.delete()   # 🔥 AUTO CLEAN
            except:
                song.delete()

        return valid_songs


class PlaylistViewSet(viewsets.ModelViewSet):
    queryset = Playlist.objects.all()
    serializer_class = PlaylistSerializer


import base64
import requests
from django.http import JsonResponse


def spotify_token(request):

    client_id = "24bfea6bb4b64affb46b700da4451ec7"
    client_secret = "ec4d01ac1f384f7c8eaf5027f9510e5b"

    auth_str = f"{client_id}:{client_secret}"
    auth_bytes = auth_str.encode("utf-8")
    auth_base64 = base64.b64encode(auth_bytes).decode("utf-8")

    url = "https://accounts.spotify.com/api/token"

    headers = {
        "Authorization": f"Basic {auth_base64}",
        "Content-Type": "application/x-www-form-urlencoded",
    }

    data = {
        "grant_type": "client_credentials"
    }

    response = requests.post(url, headers=headers, data=data)

    return JsonResponse(response.json())


def spotify_songs(request):

    client_id = "24bfea6bb4b64affb46b700da4451ec7"
    client_secret = "ec4d01ac1f384f7c8eaf5027f9510e5b"

    auth_string = f"{client_id}:{client_secret}"
    auth_base64 = base64.b64encode(auth_string.encode()).decode()

    token_res = requests.post(
        "https://accounts.spotify.com/api/token",
        headers={
            "Authorization": f"Basic {auth_base64}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        data={"grant_type": "client_credentials"},
    )

    token = token_res.json().get("access_token")

    headers = {"Authorization": f"Bearer {token}"}

    params = {
        "q": "top hits",
        "type": "track",
        "limit": 10
    }

    songs_res = requests.get(
        "https://api.spotify.com/v1/search",
        headers=headers,
        params=params
    )

    return JsonResponse(songs_res.json())
    
def spotify_search(request):

    query = request.GET.get("q")

    if not query:
        return JsonResponse({"tracks": {"items": []}})

    client_id = "24bfea6bb4b64affb46b700da4451ec7"
    client_secret = "ec4d01ac1f384f7c8eaf5027f9510e5b"

    auth_string = f"{client_id}:{client_secret}"
    auth_base64 = base64.b64encode(auth_string.encode()).decode()

    # 🔐 Get token
    token_res = requests.post(
        "https://accounts.spotify.com/api/token",
        headers={
            "Authorization": f"Basic {auth_base64}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        data={"grant_type": "client_credentials"},
    )

    if token_res.status_code != 200:
        return JsonResponse({
            "error": "Token failed",
            "details": token_res.text
        })

    token = token_res.json().get("access_token")

    headers = {"Authorization": f"Bearer {token}"}

    # 🎵 Search songs
    search_res = requests.get(
        "https://api.spotify.com/v1/search",
        headers=headers,
        params={
            "q": query,
            "type": "track",
            "limit": 10
        }
    )

    if search_res.status_code != 200:
        return JsonResponse({
            "error": "Spotify search failed",
            "details": search_res.text
        })

    return JsonResponse(search_res.json())