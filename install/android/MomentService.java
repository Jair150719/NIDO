package app.nido.pareja.local;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.service.notification.*;

/** Publish only Nido's own condition. Never change the global interruption filter. */
public final class MomentService extends ConditionProviderService {
    private static volatile MomentService provider;
    private static Uri uri(Context c){
        return new Uri.Builder().scheme("condition").authority(c.getPackageName()).appendPath("momento").build();
    }
    static boolean allowed(Context c){
        return c.getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted();
    }
    private static Condition state(Context c,boolean active){
        return new Condition(uri(c),"Nuestro momento",active?Condition.STATE_TRUE:Condition.STATE_FALSE);
    }
    static boolean start(Context c,String id,long end){
        long now=System.currentTimeMillis();
        if(id.isEmpty()||end<=now||end-now>121*60000L||!allowed(c))return false;
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        SharedPreferences p=NidoAlarm.prefs(c);
        try{
            stop(c);
            ComponentName owner=new ComponentName(c,MomentService.class);
            String rule=manager.addAutomaticZenRule(new AutomaticZenRule("Nuestro momento",owner,
                uri(c),NotificationManager.INTERRUPTION_FILTER_PRIORITY,true));
            if(rule==null)return false;
            p.edit().putString("rule",rule).putLong("end",end).putString("moment",id).commit();
            NidoAlarm.schedule(c,NidoAlarm.END,end);
            if(Build.VERSION.SDK_INT>=29)manager.setAutomaticZenRuleState(rule,state(c,true));
            else if(provider!=null)provider.notifyCondition(state(c,true));
            new Handler(Looper.getMainLooper()).postDelayed(()->{
                if(id.equals(p.getString("moment",""))&&p.getLong("end",0)<=System.currentTimeMillis())stop(c);
            },Math.max(1,end-System.currentTimeMillis()+50));
            return true;
        }catch(Exception e){stop(c);return false;}
    }
    static synchronized void stop(Context c){
        SharedPreferences p=NidoAlarm.prefs(c);
        String rule=p.getString("rule","");
        p.edit().remove("end").remove("moment").apply();
        if(rule.isEmpty())return;
        NidoAlarm.cancel(c,NidoAlarm.END);
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        try{
            if(provider!=null)provider.notifyCondition(state(c,false));
            if(Build.VERSION.SDK_INT>=29)manager.setAutomaticZenRuleState(rule,state(c,false));
        }catch(Exception ignored){}
        try{
            if(manager.removeAutomaticZenRule(rule)||manager.getAutomaticZenRule(rule)==null)
                p.edit().remove("rule").apply();
        }catch(Exception ignored){}
    }
    @Override public void onConnected(){provider=this;}
    @Override public void onSubscribe(Uri id){
        if(uri(this).equals(id))notifyCondition(state(this,NidoAlarm.prefs(this).getLong("end",0)>System.currentTimeMillis()));
    }
    @Override public void onUnsubscribe(Uri id){}
    @Override public void onDestroy(){if(provider==this)provider=null;super.onDestroy();}
}
