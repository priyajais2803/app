import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/enrollment_provider.dart';
import '../../widgets/course_card.dart';

class MyCoursesScreen extends StatelessWidget {
  const MyCoursesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Courses'),
        automaticallyImplyLeading: false,
      ),
      body: Consumer<EnrollmentProvider>(
        builder: (context, enrollmentProvider, _) {
          if (enrollmentProvider.isLoading &&
              enrollmentProvider.enrollments.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }

          if (enrollmentProvider.error != null &&
              enrollmentProvider.enrollments.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.error_outline, size: 48, color: Colors.red),
                  const SizedBox(height: 16),
                  Text(enrollmentProvider.error!),
                  const SizedBox(height: 16),
                  ElevatedButton(
                    onPressed: () => enrollmentProvider.fetchEnrollments(),
                    child: const Text('Retry'),
                  ),
                ],
              ),
            );
          }

          if (enrollmentProvider.enrollments.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.book_outlined,
                      size: 64, color: Colors.grey),
                  const SizedBox(height: 16),
                  const Text(
                    'No enrolled courses yet',
                    style: TextStyle(fontSize: 16, color: Colors.grey),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Explore and enroll in courses to start learning',
                    style: TextStyle(fontSize: 14, color: Colors.grey),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () => enrollmentProvider.fetchEnrollments(),
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: enrollmentProvider.enrollments.length,
              itemBuilder: (context, index) {
                final enrollment = enrollmentProvider.enrollments[index];
                final course = enrollment.course;

                if (course == null) {
                  return const SizedBox.shrink();
                }

                return CourseCard(
                  course: course,
                  showEnrolledBadge: true,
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
