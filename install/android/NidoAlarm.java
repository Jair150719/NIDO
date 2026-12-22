package app.nido.pareja.local;

import android.content.*;
import android.app.*;
import android.os.Build;
import java.util.HashSet;
import java.util.Set;

/** No plan, contact or message text enters an Intent. */
public final class NidoAlarm extends BroadcastReceiver {
    static final String END="nido.end", PLAN="nido.plan.";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("nido.alerts",Context.MODE_PRIVATE);}
    private static PendingIntent intent(Context c,String action){
        return PendingIntent.getBroadcast(c,0,new Intent(c,NidoAlarm.class).setAction(action),
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void cancel(Context c,String name){
        c.getSystemService(AlarmManager.class).cancel(intent(c,name));
    }
    static void schedule(Context c,String name,long time){
        AlarmManager alarms=c.getSystemService(AlarmManager.class);
        PendingIntent pi=intent(c,name);
        if(END.equals(name)&&(Build.VERSION.SDK_INT<31||alarms.canScheduleExactAlarms())){
            try{alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,pi);return;}
            catch(SecurityException ignored){}
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,pi);
    }
    static void replace(Context c,Set<String> next,boolean force){
        SharedPreferences p=prefs(c);
        Set<String> old=p.getStringSet("times",new HashSet<>());
        for(String value:old)if(!next.contains(value))cancel(c,PLAN+value);
        for(String value:next)if(force||!old.contains(value))schedule(c,PLAN+value,Long.parseLong(value));
        p.edit().putStringSet("times",next).apply();
    }
    @Override public void onReceive(Context c,Intent i){
        String action=i.getAction();
        SharedPreferences p=prefs(c);
        long now=System.currentTimeMillis();
        if(action==null)return;
        if(END.equals(action)){
            if(p.getLong("end",0)<=now)MomentService.stop(c);
            return;
        }
        Set<String> next=new HashSet<>(p.getStringSet("times",new HashSet<>()));
        if(action.startsWith(PLAN)){
            String value=action.substring(PLAN.length());
            if(!next.remove(value))return;
            p.edit().putStringSet("times",next).apply();
            if(now-Long.parseLong(value)<900000)NidoAlerts.post(c,2,1,true);
        }else if(Intent.ACTION_BOOT_COMPLETED.equals(action)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)){
            next.removeIf(t->Long.parseLong(t)<=now);
            replace(c,next,true);
            long end=p.getLong("end",0);
            if(end<=now)MomentService.stop(c);
            else schedule(c,END,end);
        }
    }
}
