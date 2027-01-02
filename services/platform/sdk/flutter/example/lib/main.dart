import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:universal_db/universal_db.dart';

void main() => runApp(const MaterialApp(home: Demo()));
class Demo extends StatefulWidget {
  const Demo({super.key});
  @override
  State<Demo> createState()=>_DemoState();
}
class _DemoState extends State<Demo> {
  static const base=String.fromEnvironment('UD_BASE');
  final db=UniversalClient(base);
  final vault=const FlutterSecureStorage();
  final email=TextEditingController();
  final password=TextEditingController();
  final key=Uri.encodeComponent(base);
  String message='Checking session';
  bool busy=false, loggedIn=false;
  @override
  void initState(){super.initState(); run(restore:true);}
  Future<void> run({bool restore=false, bool logout=false}) async {
    if(busy)return;
    setState(()=>busy=true);
    try{
      if(logout){
        await vault.delete(key:key);
        loggedIn=false;
        await db.logout();
        message='Signed out';
        return;
      }
      if(restore){
        final token=await vault.read(key:key);
        if(token==null){message='Sign in';return;}
        await db.restore(token);
      }else{
        await db.login(email.text.trim(),password.text);
      }
      await vault.write(key:key,value:db.refreshToken);
      loggedIn=true;
      final rows=await db.list('items');
      message='Items: ${rows.length}';
    }on ApiError catch(e){
      if(e.status==401){await vault.delete(key:key);loggedIn=false;}
      message=e.toString();
    }catch(_){message='Connection or secure storage unavailable';}
    finally{if(mounted){password.clear();setState(()=>busy=false);}}
  }
  @override
  void dispose(){email.dispose();password.dispose();db.close();super.dispose();}
  @override
  Widget build(BuildContext context)=>Scaffold(
    appBar:AppBar(title:const Text('Universal Database')),
    body:ListView(padding:const EdgeInsets.all(24),children:[
      Text(message),
      if(!loggedIn)...[
        TextField(controller:email, decoration:const InputDecoration(labelText:'Email')),
        TextField(controller:password,obscureText:true,decoration:const InputDecoration(labelText:'Password')),
      ],
      ElevatedButton(onPressed:busy?null:()=>run(logout:loggedIn),child:Text(loggedIn?'Sign out':'Sign in')),
    ]));
}
