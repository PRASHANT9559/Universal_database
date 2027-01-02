import 'dart:convert';
import 'dart:io';

class ApiError implements Exception {
  final int status;
  ApiError(this.status);
  @override
  String toString() => 'Platform request failed ($status)';
}

class UniversalClient {
  final Uri _base;
  final _http = HttpClient()..connectionTimeout = const Duration(seconds: 15);
  Map<String, dynamic>? _session;
  UniversalClient(String base) : _base = Uri.parse(base) {
    final local = ['localhost','127.0.0.1','::1'].contains(_base.host);
    if (_base.userInfo.isNotEmpty || _base.hasQuery || _base.hasFragment ||
        _base.host.isEmpty || !(_base.scheme=='https' || (local && _base.scheme=='http')) ||
        !RegExp(r'^/v1/[a-z][a-z0-9-]{0,39}/(development|test|production)$').hasMatch(_base.path)) {
      throw ArgumentError('Use a project HTTPS base or loopback');
    }
  }

  Future<dynamic> _call(String path,[String method='GET',Map<String,dynamic>? body]) async {
    final request = await _http.openUrl(method,_base.replace(path:_base.path+path));
    request.followRedirects=false;
    if (_session!=null) request.headers.set('authorization','Bearer ${_session!["access"]}');
    if (body!=null) {
      request.headers.contentType=ContentType.json;
      request.add(utf8.encode(jsonEncode(body)));
    }
    final response = await request.close().timeout(const Duration(seconds:15));
    final content = await utf8.decoder.bind(response).join().timeout(const Duration(seconds:15));
    if(response.statusCode<200 || response.statusCode>=300) throw ApiError(response.statusCode);
    return jsonDecode(content);
  }

  Future<void> login(String email,String password) async {
    _session=null;
    _session=await _call('/login','POST',{'email':email,'password':password});
  }
  String get refreshToken=>_session!['refresh'];
  Future<void> restore(String refresh) async {
    _session=null;
    _session=await _call('/refresh','POST',{'refresh':refresh});
  }
  Future<void> logout() async {
    try {await _call('/logout','POST');} finally {_session=null;}
  }
  String _path(String table) {
    if(!RegExp(r'^[A-Za-z_][A-Za-z0-9_]*$').hasMatch(table)) throw ArgumentError('Invalid table');
    return '/data/'+table;
  }
  Future<List<dynamic>> list(String table) async => await _call(_path(table));
  Future<Map<String,dynamic>> insert(String table,Map<String,dynamic> data) async => await _call(_path(table),'POST',data);
  Future<Map<String,dynamic>> update(String table,int id,Map<String,dynamic> data) async => await _call('${_path(table)}/$id','PATCH',data);
  Future<void> delete(String table,int id) async {await _call('${_path(table)}/$id','DELETE');}
  void close()=>_http.close(force:true);
}
