class ApiConfig {
  // Change this to your backend URL
  static const String baseUrl = 'http://localhost:5000/api';

  // Auth endpoints
  static const String register = '$baseUrl/auth/register';
  static const String login = '$baseUrl/auth/login';

  // User endpoints
  static const String profile = '$baseUrl/users/profile';
  static const String users = '$baseUrl/users';

  // Course endpoints
  static const String courses = '$baseUrl/courses';
  static String courseDetail(String id) => '$baseUrl/courses/$id';

  // Lesson endpoints
  static String courseLessons(String courseId) =>
      '$baseUrl/courses/$courseId/lessons';
  static String lessonDetail(String id) => '$baseUrl/lessons/$id';

  // Enrollment endpoints
  static String enrollInCourse(String courseId) =>
      '$baseUrl/courses/$courseId/enroll';
  static const String enrollments = '$baseUrl/enrollments';

  // Health
  static const String health = '$baseUrl/health';
}
