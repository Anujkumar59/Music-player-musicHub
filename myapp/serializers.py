from rest_framework import serializers
from .models import Song, Playlist
from mutagen.mp3 import MP3
from mutagen.id3 import ID3
from django.core.files.base import ContentFile
import base64


class SongSerializer(serializers.ModelSerializer):
    class Meta:
        model = Song
        fields = "__all__"
    def create(self, validated_data):
        audio = MP3(song.file.path)
        song.duration = audio.info.length
        song.save()

        song = Song.objects.create(**validated_data)

        try:
            audio = MP3(song.file.path, ID3=ID3)

            if audio.tags:
                for tag in audio.tags.values():

                    if tag.FrameID == "APIC":  # album cover

                        image_data = tag.data

                        song.cover.save(
                            f"{song.id}.jpg",
                            ContentFile(image_data),
                            save=True
                        )

                        break

        except Exception as e:
            print("Cover extraction error:", e)

        return song


class PlaylistSerializer(serializers.ModelSerializer):
    songs = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Song.objects.all(),
        required=False
    )

    class Meta:
        model = Playlist
        fields = "__all__"