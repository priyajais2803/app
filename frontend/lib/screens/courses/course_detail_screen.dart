import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../models/course.dart';
import '../../models/lesson.dart';
import '../../providers/auth_provider.dart';
import '../../providers/enrollment_provider.dart';
import '../../services/course_service.dart';
import '../../services/lesson_service.dart';
import '../../services/api_service.dart';

class CourseDetailScreen extends StatefulWidget {
  final String courseId;
  const CourseDetailScreen({super.key, required this.courseId});

  @override
  State<CourseDetailScreen> createState() => _CourseDetailScreenState();
}

class _CourseDetailScreenState extends State<CourseDetailScreen> {
  Course? _course;
  List<Lesson> _lessons = [];
  bool _isEnrolled = false;
  int _lessonCount = 0;
  bool _isLoading = true;
  bool _isEnrolling = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadCourseDetail();
  }

  Future<void> _loadCourseDetail() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final result = await CourseService.getCourse(widget.courseId);
      _course = result['course'] as Course;
      _isEnrolled = result['isEnrolled'] as bool;
      _lessonCount = result['lessonCount'] as int;

      // If enrolled or admin, load lessons
      if (!mounted) return;
      final authProv = context.read<AuthProvider>();
      if (_isEnrolled || (authProv.isAdmin)) {
        try {
          _lessons = await LessonService.listLessons(widget.courseId);
        } catch (_) {
          // Lessons failed — not critical
        }
      }

      setState(() => _isLoading = false);
    } on ApiException catch (e) {
      setState(() {
        _error = e.message;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = 'Failed to load course details.';
        _isLoading = false;
      });
    }
  }

  Future<void> _handleEnroll() async {
    final authProvider = context.read<AuthProvider>();
    if (!authProvider.isLoggedIn) {
      Navigator.pushNamed(context, '/login');
      return;
    }

    setState(() => _isEnrolling = true);

    final enrollmentProvider = context.read<EnrollmentProvider>();
    final success = await enrollmentProvider.enroll(widget.courseId);

    if (mounted) {
      if (success) {
        setState(() {
          _isEnrolled = true;
          _isEnrolling = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Enrolled successfully!'),
            backgroundColor: Colors.green,
          ),
        );
        // Load lessons now that user is enrolled
        try {
          _lessons = await LessonService.listLessons(widget.courseId);
          if (mounted) setState(() {});
        } catch (_) {}
      } else {
        setState(() => _isEnrolling = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(enrollmentProvider.error ?? 'Failed to enroll'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_course?.title ?? 'Course Detail')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(_error!, style: const TextStyle(color: Colors.red)),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _loadCourseDetail,
                        child: const Text('Retry'),
                      ),
                    ],
                  ),
                )
              : _buildContent(),
    );
  }

  Widget _buildContent() {
    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Thumbnail
          if (_course?.thumbnailUrl != null &&
              _course!.thumbnailUrl!.isNotEmpty)
            CachedNetworkImage(
              imageUrl: _course!.thumbnailUrl!,
              height: 220,
              width: double.infinity,
              fit: BoxFit.cover,
              placeholder: (context2, url) =>
                  Container(height: 220, color: Colors.grey[300]),
              errorWidget: (context2, url, error) => Container(
                height: 220,
                color: Colors.grey[300],
                child: const Icon(Icons.image, size: 64, color: Colors.grey),
              ),
            )
          else
            Container(
              height: 220,
              width: double.infinity,
              color: Theme.of(context).colorScheme.primary.withAlpha(30),
              child: Icon(
                Icons.school,
                size: 80,
                color: Theme.of(context).colorScheme.primary,
              ),
            ),

          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Title
                Text(
                  _course!.title,
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 8),

                // Creator & price row
                Row(
                  children: [
                    if (_course!.creatorName != null) ...[
                      const Icon(Icons.person, size: 16, color: Colors.grey),
                      const SizedBox(width: 4),
                      Text(
                        _course!.creatorName!,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                      const Spacer(),
                    ],
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: _course!.isFree
                            ? Colors.green
                            : Theme.of(context).colorScheme.primary,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        _course!.priceDisplay,
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),

                // Lesson count
                Text(
                  '$_lessonCount lesson${_lessonCount != 1 ? 's' : ''}',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 16),

                // Description
                if (_course!.description != null &&
                    _course!.description!.isNotEmpty) ...[
                  Text(
                    'About this course',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _course!.description!,
                    style: Theme.of(context).textTheme.bodyLarge,
                  ),
                  const SizedBox(height: 24),
                ],

                // Enroll button
                if (!_isEnrolled) ...[
                  SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: ElevatedButton.icon(
                      onPressed: _isEnrolling ? null : _handleEnroll,
                      icon: _isEnrolling
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                  strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.add),
                      label: Text(
                          _isEnrolling ? 'Enrolling...' : 'Enroll Now'),
                    ),
                  ),
                  const SizedBox(height: 24),
                ],

                // Lessons list
                if (_isEnrolled && _lessons.isNotEmpty) ...[
                  Text(
                    'Lessons',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  ListView.separated(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: _lessons.length,
                    separatorBuilder: (context2, index) => const Divider(height: 1),
                    itemBuilder: (context, index) {
                      final lesson = _lessons[index];
                      return ListTile(
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(context)
                              .colorScheme
                              .primary
                              .withAlpha(30),
                          child: Icon(
                            lesson.isVideo
                                ? Icons.play_circle_outline
                                : Icons.picture_as_pdf,
                            color: Theme.of(context).colorScheme.primary,
                          ),
                        ),
                        title: Text(lesson.title),
                        subtitle: Text(
                          lesson.isVideo ? 'Video' : 'PDF',
                          style:
                              const TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                        trailing: const Icon(
                            Icons.chevron_right, color: Colors.grey),
                        onTap: () {
                          Navigator.pushNamed(
                            context,
                            '/lesson',
                            arguments: lesson.id,
                          );
                        },
                      );
                    },
                  ),
                ],

                if (_isEnrolled && _lessons.isEmpty) ...[
                  const SizedBox(height: 16),
                  const Center(
                    child: Text(
                      'No lessons available yet.',
                      style: TextStyle(color: Colors.grey),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
