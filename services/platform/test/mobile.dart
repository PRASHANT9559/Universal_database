import 'dart:io';
import '../sdk/flutter/lib/universal_db.dart';

Future<void> main() async {
  final base=Platform.environment['UD_BASE']!;
  final first=UniversalClient(base);
  final next=UniversalClient(base);
  try{
    await first.login(Platform.environment['UD_EMAIL']!,Platform.environment['UD_PASSWORD']!);
    await next.restore(first.refreshToken);
    if(next.refreshToken==first.refreshToken) throw StateError('Token did not rotate');
    try{
      await first.list('items');
      throw StateError('Old session still valid');
    }on ApiError catch(e){if(e.status!=401)rethrow;}
    final row=await next.insert('items',{'name':'Flutter'});
    await next.update('items',row['id'],{'name':'Dart'});
    if(!(await next.list('items')).any((x)=>x['name']=='Dart'))throw StateError('Missing item');
    await next.delete('items',row['id']);
    await next.logout();
    print('Dart integration OK');
  }finally{first.close();next.close();}
}
