import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/course_provider.dart';
import '../../widgets/course_card.dart';

class CourseListScreen extends StatelessWidget {
  const CourseListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Explore Courses'),
        automaticallyImplyLeading: false,
      ),
      body: Consumer<CourseProvider>(
        builder: (context, courseProvider, _) {
          if (courseProvider.isLoading && courseProvider.courses.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }

          if (courseProvider.error != null && courseProvider.courses.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.error_outline, size: 48, color: Colors.red),
                  const SizedBox(height: 16),
                  Text(courseProvider.error!),
                  const SizedBox(height: 16),
                  ElevatedButton(
                    onPressed: () =>
                        courseProvider.fetchCourses(refresh: true),
                    child: const Text('Retry'),
                  ),
                ],
              ),
            );
          }

          if (courseProvider.courses.isEmpty) {
            return const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.school_outlined, size: 64, color: Colors.grey),
                  SizedBox(height: 16),
                  Text(
                    'No courses available yet',
                    style: TextStyle(fontSize: 16, color: Colors.grey),
                  ),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () => courseProvider.fetchCourses(refresh: true),
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: courseProvider.courses.length +
                  (courseProvider.hasMore ? 1 : 0),
              itemBuilder: (context, index) {
                if (index == courseProvider.courses.length) {
                  // Load more indicator
                  courseProvider.loadMore();
                  return const Padding(
                    padding: EdgeInsets.all(16),
                    child: Center(child: CircularProgressIndicator()),
                  );
                }

                final course = courseProvider.courses[index];
                return CourseCard(
                  course: course,
                  onTap: () {
                    Navigator.pushNamed(
                      context,
                      '/course-detail',
                      arguments: course.id,
                    );
                  },
                );
              },
            ),
          );
        },
      ),
    );
  }
}
