package app.nido.pareja.local;

import android.app.*;
import android.os.Build;
import android.provider.Settings;
import android.content.*;
import android.content.pm.PackageManager;
import android.webkit.*;
import java.util.*;

public final class NidoAlerts {
    private final Activity activity;
    private final WebView web;
    private final NotificationManager manager;
    private static final String OPEN="app.nido.pareja.local.NOTICES";
    private static final String[] channels={"Conversaciones","Gestos","Planes","Cartas","Hidratación"};
    private static final String[] titles={"Mensaje nuevo","Un gesto de cariño","Hay novedades en el calendario","Una carta para ti","Una pausa para tomar agua"};
    private boolean pending;
    NidoAlerts(Activity a,WebView w){
        activity=a;web=w;
        manager=a.getSystemService(NotificationManager.class);
        for(int i=0;i<channels.length;i++){
            NotificationChannel channel=new NotificationChannel("nido."+i,channels[i],NotificationManager.IMPORTANCE_DEFAULT);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            manager.createNotificationChannel(channel);
        }
    }
    synchronized void receive(Intent i){
        if(OPEN.equals(i.getAction())){pending=true;i.setAction(null);}
    }
    void changed(){web.post(()->web.evaluateJavascript("window.dispatchEvent(new Event('nido-resume'))",null));}
    @JavascriptInterface public synchronized boolean openInbox(){
        boolean take=pending;pending=false;return take;
    }
    @JavascriptInterface public boolean enabled(){return manager.areNotificationsEnabled();}
    @JavascriptInterface public boolean policy(){return MomentService.allowed(activity);}
    @JavascriptInterface public void configure(boolean focus){
        activity.runOnUiThread(()->{
            try{
                if(focus)activity.startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
                else if(Build.VERSION.SDK_INT>=33 && activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED
                    &&!NidoAlarm.prefs(activity).getBoolean("asked",false)){
                    NidoAlarm.prefs(activity).edit().putBoolean("asked",true).apply();
                    activity.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},13);
                }else activity.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE,activity.getPackageName()));
            }catch(Exception e){
                activity.startActivity(new Intent(Settings.ACTION_SETTINGS));
            }
        });
    }
    @JavascriptInterface public boolean silence(String id,double until){
        return MomentService.start(activity.getApplicationContext(),id,(long)until);
    }
    @JavascriptInterface public void release(){MomentService.stop(activity.getApplicationContext());}
    @JavascriptInterface public String mode(){
        SharedPreferences p=NidoAlarm.prefs(activity);
        if(p.getLong("end",0)<=System.currentTimeMillis())return "";
        return p.getString("moment","");
    }
    @JavascriptInterface public boolean quiet(){
        int state=manager.getCurrentInterruptionFilter();
        return state!=NotificationManager.INTERRUPTION_FILTER_ALL&&state!=NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
    }
    @JavascriptInterface public void sync(String ids,String times,double mutedUntil,boolean muted){
        SharedPreferences p=NidoAlarm.prefs(activity);
        String active=p.getString("moment","");
        if(!active.isEmpty()&&(!Arrays.asList(ids.split(",")).contains(active)||mode().isEmpty()))release();
        p.edit().putLong("mutedUntil",(long)mutedUntil).putBoolean("muted",muted).apply();
        if(muted||mutedUntil>System.currentTimeMillis())manager.cancelAll();
        Set<String> next=new HashSet<>();
        if(!muted)for(String value:times.split(",")){
            if(value.matches("[0-9]{13}")&&Long.parseLong(value)>System.currentTimeMillis())next.add(value);
            if(next.size()>=32)break;
        }
        NidoAlarm.replace(activity,next,false);
    }
    @JavascriptInterface public void reset(){
        release();
        sync("","",0,true);
        manager.cancelAll();
    }
    @JavascriptInterface public void seen(){manager.cancelAll();}
    @JavascriptInterface public void notice(int kind,int count){post(activity,kind,count,false);}
    static void post(Context c,int type,int count,boolean reminder){
        SharedPreferences p=NidoAlarm.prefs(c);
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        if(!manager.areNotificationsEnabled()||p.getBoolean("muted",false)||p.getLong("mutedUntil",0)>System.currentTimeMillis()
          ||type<0||type>=channels.length||count<1)return;
        Intent open=new Intent(c,NidoActivity.class).setAction(OPEN)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap=PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        int icon=c.getResources().getIdentifier("nido_alert","drawable",c.getPackageName());
        String text=reminder?"Tienen un plan pronto":count>1?count+" novedades en "+channels[type]:titles[type];
        Notification safe=new Notification.Builder(c,"nido."+type).setSmallIcon(icon)
            .setContentTitle("Nido").setContentText("Tienes una novedad").build();
        Notification n=new Notification.Builder(c,"nido."+type).setSmallIcon(icon).setColor(0xffc34d5f)
            .setContentTitle(text).setContentText("Toca para abrir Nido").setContentIntent(tap)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(safe)
            .setAutoCancel(true).setNumber(count).build();
        try{manager.notify(reminder?199:100+type,n);}catch(SecurityException ignored){}
    }
}
