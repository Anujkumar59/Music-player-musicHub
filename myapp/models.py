from django.db import models
import os

class Song(models.Model):
    title = models.CharField(max_length=255 ,unique=True)
    artist = models.CharField(max_length=255, default="Unknown Artist")
    file = models.FileField(upload_to="songs/")
    cover = models.ImageField(upload_to="covers/", blank=True, null=True)
    duration = models.FloatField(null=True, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def delete(self, *args, **kwargs):
        if self.file and os.path.isfile(self.file.path):
           os.remove(self.file.path)

        if self.cover and os.path.isfile(self.cover.path):
           os.remove(self.cover.path)

        super().delete(*args, **kwargs)

    def __str__(self):
        return self.title

class Playlist(models.Model):
    name = models.CharField(max_length=255 , unique=True)
    description = models.TextField(blank=True)
    songs = models.ManyToManyField(Song, related_name="playlists", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name