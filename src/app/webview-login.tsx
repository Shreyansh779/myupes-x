import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { LOGIN_URL, type Session } from '../api/client';
import { Screen, StackHeader } from '../components/Screen';
import { useAuth } from '../store/auth';
import { useTheme } from '../theme';

// Runs inside the UPES web page (on-device). Hooks the gateway requests and
// grabs the token + the required headers the moment the portal calls its API,
// then hands them to the app. Nothing leaves the device.
const INJECT = `(function(){
  if(window.__mx) return; window.__mx=1;
  function post(p){ try{ window.ReactNativeWebView.postMessage(JSON.stringify(p)); }catch(e){} }
  var sent=false;
  function grab(h){
    if(sent||!h) return;
    var auth=h['Authorization']||h['authorization']||'';
    var sec=h['x-appsecret']||h['X-Appsecret']; var sid=h['x-studentUniqueId']||h['x-studentuniqueid'];
    if(!auth||!sec||!sid) return;
    sent=true;
    var refresh=null,userId=null;
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); var o=JSON.parse(localStorage.getItem(k)||'null'); if(o&&o.Identity&&o.Identity.AccessToken){ refresh=o.Identity.RefreshToken||null; if(o.UserInfo) userId=o.UserInfo.UserId; break; } }catch(e){} }catch(e){}
    post({type:'session', token:String(auth).replace(/^Bearer\\s+/i,''), appsecret:sec, studentId:sid,
      applicationName:h['x-applicationname']||'connectportal', requestFrom:h['x-requestfrom']||'web',
      refresh:refresh, userId:userId!=null?String(userId):null});
  }
  var XO=XMLHttpRequest.prototype.open, XS=XMLHttpRequest.prototype.send, XH=XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.open=function(m,u){this.__u=u;this.__h={};return XO.apply(this,arguments);};
  XMLHttpRequest.prototype.setRequestHeader=function(n,v){(this.__h=this.__h||{})[n]=v;return XH.apply(this,arguments);};
  XMLHttpRequest.prototype.send=function(b){try{if((this.__u||'').indexOf('/apigateway/')>-1) grab(this.__h);}catch(e){} return XS.apply(this,arguments);};
  var OF=window.fetch;
  if(OF){ window.fetch=function(u,o){ try{ var url=typeof u==='string'?u:(u&&u.url); if(url&&url.indexOf('/apigateway/')>-1){ var h={}; var hh=(o&&o.headers)||{}; if(hh.forEach) hh.forEach(function(v,n){h[n]=v;}); else for(var n in hh) h[n]=hh[n]; grab(h); } }catch(e){} return OF.apply(this,arguments); }; }
})(); true;`;

export default function WebviewLogin() {
  const t = useTheme();
  const { completeLogin } = useAuth();
  const [capturing, setCapturing] = useState(false);
  const done = useRef(false);

  const onMessage = async (e: WebViewMessageEvent) => {
    if (done.current) return;
    let data: any;
    try {
      data = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (data?.type !== 'session' || !data.token || !data.studentId) return;
    done.current = true;
    setCapturing(true);
    const s: Session = {
      token: data.token,
      refresh: data.refresh ?? null,
      studentId: data.studentId,
      userId: data.userId ?? null,
      appsecret: data.appsecret,
      applicationName: data.applicationName ?? 'connectportal',
      requestFrom: data.requestFrom ?? 'web',
    };
    await completeLogin(s);
    router.replace('/(tabs)');
  };

  return (
    <Screen>
      <StackHeader title="Sign in" subtitle="UPES single sign-on" />
      <View style={{ flex: 1 }}>
        <WebView
          source={{ uri: LOGIN_URL }}
          injectedJavaScriptBeforeContentLoaded={INJECT}
          onMessage={onMessage}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          startInLoadingState
          originWhitelist={['*']}
          renderLoading={() => (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
              <ActivityIndicator color={t.tint} />
            </View>
          )}
        />
        {capturing && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
            <ActivityIndicator color={t.tint} size="large" />
            <Text style={{ color: t.text, fontWeight: '700', marginTop: 12 }}>Signing you in…</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}
