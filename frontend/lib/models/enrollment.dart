import 'course.dart';

class Enrollment {
  final String id;
  final String userId;
  final String courseId;
  final DateTime? enrolledAt;
  final Course? course;

  Enrollment({
    required this.id,
    required this.userId,
    required this.courseId,
    this.enrolledAt,
    this.course,
  });

  factory Enrollment.fromJson(Map<String, dynamic> json) {
    return Enrollment(
      id: json['id'] ?? '',
      userId: json['user_id'] ?? '',
      courseId: json['course_id'] ?? '',
      enrolledAt: json['enrolled_at'] != null
          ? DateTime.tryParse(json['enrolled_at'])
          : null,
      course:
          json['course'] != null ? Course.fromJson(json['course']) : null,
    );
  }
}
