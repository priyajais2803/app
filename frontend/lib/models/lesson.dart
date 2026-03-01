class Lesson {
  final String id;
  final String courseId;
  final String title;
  final String type; // 'video' or 'pdf'
  final String fileUrl;
  final int sortOrder;
  final String? signedUrl;
  final String? courseTitle;
  final DateTime? createdAt;

  Lesson({
    required this.id,
    required this.courseId,
    required this.title,
    required this.type,
    required this.fileUrl,
    required this.sortOrder,
    this.signedUrl,
    this.courseTitle,
    this.createdAt,
  });

  factory Lesson.fromJson(Map<String, dynamic> json) {
    String? courseTitle;
    if (json['course'] != null) {
      courseTitle = json['course']['title'];
    }

    return Lesson(
      id: json['id'] ?? '',
      courseId: json['course_id'] ?? '',
      title: json['title'] ?? '',
      type: json['type'] ?? 'video',
      fileUrl: json['file_url'] ?? '',
      sortOrder: json['sort_order'] ?? 0,
      signedUrl: json['signed_url'],
      courseTitle: courseTitle,
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'])
          : null,
    );
  }

  bool get isVideo => type == 'video';
  bool get isPdf => type == 'pdf';
}
