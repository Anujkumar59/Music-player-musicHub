from rest_framework import serializers
from .models import Song, Playlist
from mutagen.mp3 import MP3
from mutagen.id3 import ID3
from django.core.files.base import ContentFile


class SongSerializer(serializers.ModelSerializer):
    class Meta:
        model = Song
        fields = "__all__"
    def create(self, validated_data):
    # 1️⃣ Create song first
        song = Song.objects.create(**validated_data)

        try:
        # 2️⃣ Extract duration
            audio = MP3(song.file.path)
            song.duration = audio.info.length

        # 3️⃣ Extract cover
            audio_tags = MP3(song.file.path, ID3=ID3)

            if audio_tags.tags:
               for tag in audio_tags.tags.values():
                   if tag.FrameID == "APIC":
                      image_data = tag.data

                      song.cover.save(
                          f"{song.id}.jpg",
                          ContentFile(image_data),
                          save=False
                      )
                      break

            song.save()

        except Exception as e:
            print("Audio processing error:", e)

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