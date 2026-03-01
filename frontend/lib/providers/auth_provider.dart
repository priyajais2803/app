import 'package:flutter/material.dart';
import '../models/user.dart';
import '../services/auth_service.dart';
import '../services/user_service.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  User? _user;
  bool _isLoading = false;
  String? _error;

  User? get user => _user;
  bool get isLoading => _isLoading;
  bool get isLoggedIn => _user != null;
  bool get isAdmin => _user?.isAdmin ?? false;
  String? get error => _error;

  /// Try auto-login with stored token.
  Future<bool> tryAutoLogin() async {
    final hasToken = await AuthService.hasToken();
    if (!hasToken) return false;

    try {
      _user = await UserService.getProfile();
      notifyListeners();
      return true;
    } catch (e) {
      // Token expired or invalid — clear it
      await AuthService.logout();
      return false;
    }
  }

  /// Register a new account.
  Future<bool> register({
    required String name,
    required String email,
    required String password,
  }) async {
    _setLoading(true);
    _error = null;
    try {
      final result = await AuthService.register(
        name: name,
        email: email,
        password: password,
      );
      _user = result['user'] as User;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _setLoading(false);
      return false;
    } catch (e) {
      _error = 'Connection error. Please try again.';
      _setLoading(false);
      return false;
    }
  }

  /// Log in.
  Future<bool> login({
    required String email,
    required String password,
  }) async {
    _setLoading(true);
    _error = null;
    try {
      final result = await AuthService.login(
        email: email,
        password: password,
      );
      _user = result['user'] as User;
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _setLoading(false);
      return false;
    } catch (e) {
      _error = 'Connection error. Please try again.';
      _setLoading(false);
      return false;
    }
  }

  /// Log out.
  Future<void> logout() async {
    await AuthService.logout();
    _user = null;
    notifyListeners();
  }

  /// Update profile.
  Future<bool> updateProfile({String? name, String? avatarUrl}) async {
    _setLoading(true);
    _error = null;
    try {
      _user = await UserService.updateProfile(
        name: name,
        avatarUrl: avatarUrl,
      );
      _setLoading(false);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _setLoading(false);
      return false;
    } catch (e) {
      _error = 'Connection error. Please try again.';
      _setLoading(false);
      return false;
    }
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
