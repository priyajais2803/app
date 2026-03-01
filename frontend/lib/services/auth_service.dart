import '../config/api_config.dart';
import '../models/user.dart';
import 'api_service.dart';

class AuthService {
  /// Register a new user. Returns {token, user}.
  static Future<Map<String, dynamic>> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final data = await ApiService.post(
      ApiConfig.register,
      body: {'name': name, 'email': email, 'password': password},
    );
    await ApiService.saveToken(data['token']);
    return {
      'token': data['token'],
      'user': User.fromJson(data['user']),
    };
  }

  /// Login. Returns {token, user}.
  static Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final data = await ApiService.post(
      ApiConfig.login,
      body: {'email': email, 'password': password},
    );
    await ApiService.saveToken(data['token']);
    return {
      'token': data['token'],
      'user': User.fromJson(data['user']),
    };
  }

  /// Logout — clears stored token.
  static Future<void> logout() async {
    await ApiService.deleteToken();
  }

  /// Check if user has a stored token (for auto-login).
  static Future<bool> hasToken() async {
    final token = await ApiService.getToken();
    return token != null && token.isNotEmpty;
  }
}
