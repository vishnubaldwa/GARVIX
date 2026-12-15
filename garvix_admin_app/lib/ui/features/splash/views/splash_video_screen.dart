import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

/// Full-screen animated brand splash screen that plays the official
/// GARVIX signal-bloom intro video with sound on launch, then smoothly
/// hands off to the authenticated app shell or login screen.
class SplashVideoScreen extends StatefulWidget {
  const SplashVideoScreen({
    super.key,
    required this.onCompleted,
    this.assetPath = 'assets/splash/garvix-splash.mp4',
  });

  final VoidCallback onCompleted;
  final String assetPath;

  /// Matches Frame 0 of `garvix-splash.mp4` as well as iOS LaunchScreen and
  /// Android launch_background for a zero-flash startup transition.
  static const Color backdropColor = Color(0xFFFBFBFB);

  @override
  State<SplashVideoScreen> createState() => _SplashVideoScreenState();
}

class _SplashVideoScreenState extends State<SplashVideoScreen> {
  VideoPlayerController? _controller;
  Timer? _safetyTimer;
  Timer? _settleTimer;
  bool _hasStartedPlaying = false;
  bool _isReady = false;
  bool _completed = false;

  @override
  void initState() {
    super.initState();
    // Hard safety net so the app can never stall if a device codec fails.
    _safetyTimer = Timer(const Duration(seconds: 6), _finish);
    _initVideo();
  }

  Future<void> _initVideo() async {
    final controller = VideoPlayerController.asset(
      widget.assetPath,
      videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true),
    );
    _controller = controller;

    try {
      await controller.initialize();
      if (!mounted || _completed) return;

      await controller.setLooping(false);
      await controller.setVolume(1.0);
      controller.addListener(_handleVideoTick);

      setState(() => _isReady = true);
      await controller.play();
      _hasStartedPlaying = true;
    } catch (_) {
      // Gracefully fall through to the main app if playback fails.
      _finish();
    }
  }

  void _handleVideoTick() {
    final controller = _controller;
    if (controller == null || _completed) return;
    final value = controller.value;

    if (value.hasError) {
      _finish();
      return;
    }

    if (!value.isInitialized || value.duration <= Duration.zero) {
      return;
    }

    final reachedEnd =
        value.isCompleted ||
        (_hasStartedPlaying &&
            !value.isPlaying &&
            value.position >= value.duration - const Duration(milliseconds: 150));

    if (reachedEnd && _settleTimer == null) {
      // Hold briefly on the final settled GARVIX wordmark before crossfading.
      _settleTimer = Timer(const Duration(milliseconds: 160), _finish);
    }
  }

  void _finish() {
    if (_completed) return;
    _completed = true;
    _safetyTimer?.cancel();
    _settleTimer?.cancel();
    if (mounted) {
      widget.onCompleted();
    }
  }

  @override
  void dispose() {
    _safetyTimer?.cancel();
    _settleTimer?.cancel();
    final controller = _controller;
    if (controller != null) {
      controller.removeListener(_handleVideoTick);
      controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    final videoSize = controller?.value.size;
    final hasValidSize =
        _isReady &&
        controller != null &&
        videoSize != null &&
        videoSize.width > 0 &&
        videoSize.height > 0;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.dark,
        statusBarBrightness: Brightness.light,
        systemNavigationBarColor: SplashVideoScreen.backdropColor,
        systemNavigationBarIconBrightness: Brightness.dark,
      ),
      child: Scaffold(
        backgroundColor: SplashVideoScreen.backdropColor,
        body: SizedBox.expand(
          child: hasValidSize
              ? ClipRect(
                  child: FittedBox(
                    fit: BoxFit.cover,
                    alignment: Alignment.center,
                    child: SizedBox(
                      width: videoSize.width,
                      height: videoSize.height,
                      child: VideoPlayer(controller),
                    ),
                  ),
                )
              : const SizedBox.expand(),
        ),
      ),
    );
  }
}
