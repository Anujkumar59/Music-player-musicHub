from rest_framework.routers import DefaultRouter
from .views import SongViewSet, PlaylistViewSet

router = DefaultRouter()
router.register(r'songs', SongViewSet)
router.register(r'playlists', PlaylistViewSet)

urlpatterns = router.urls