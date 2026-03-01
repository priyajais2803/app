import 'package:flutter/material.dart';
import '../models/enrollment.dart';
import '../services/enrollment_service.dart';
import '../services/api_service.dart';

class EnrollmentProvider extends ChangeNotifier {
  List<Enrollment> _enrollments = [];
  bool _isLoading = false;
  String? _error;

  List<Enrollment> get enrollments => _enrollments;
  bool get isLoading => _isLoading;
  String? get error => _error;

  /// Fetch the current user's enrollments.
  Future<void> fetchEnrollments() async {
    _setLoading(true);
    _error = null;
    try {
      _enrollments = await EnrollmentService.getMyEnrollments();
      _setLoading(false);
    } on ApiException catch (e) {
      _error = e.message;
      _setLoading(false);
    } catch (e) {
      _error = 'Failed to load enrollments.';
      _setLoading(false);
    }
  }

  /// Enroll in a course.
  Future<bool> enroll(String courseId) async {
    _setLoading(true);
    _error = null;
    try {
      final enrollment = await EnrollmentService.enroll(courseId);
      _enrollments.insert(0, enrollment);
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _setLoading(false);
      return false;
    } catch (e) {
      _error = 'Failed to enroll.';
      _setLoading(false);
      return false;
    }
  }

  /// Check if user is enrolled in a specific course.
  bool isEnrolledIn(String courseId) {
    return _enrollments.any((e) => e.courseId == courseId);
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }

  void _setLoading(bool val) {
    _isLoading = val;
    notifyListeners();
  }
}
