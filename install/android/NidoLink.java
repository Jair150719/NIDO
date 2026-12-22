package app.nido.pareja.local;

import android.app.Activity;
import android.content.*;
import android.net.*;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.*;
import java.net.*;
import static app.nido.pareja.local.WifiFrames.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.Enumeration;

/** Local only, one length-delimited ciphertext per direction. No HTTP, URL or
 * arbitrary port support. Authentication and pairing live in nearby.ts. */
public final class NidoLink {
    private static final int PORT=39721;
    private final Activity activity;
    private final WebView web;
    private final AtomicInteger sequence=new AtomicInteger();
    private final ConcurrentMap<Integer,String> packets=new ConcurrentHashMap<>();
    private final ConcurrentMap<Integer,BlockingQueue<String>> replies=new ConcurrentHashMap<>();
    private final ExecutorService pool=new ThreadPoolExecutor(0,4,20,TimeUnit.SECONDS,new SynchronousQueue<Runnable>());
    private volatile ServerSocket listener;
    private volatile boolean destroyed=false;
    NidoLink(Activity a,WebView w){activity=a;web=w;}
    @JavascriptInterface public String address(){
        try{
            ConnectivityManager cm=(ConnectivityManager)activity.getSystemService(Context.CONNECTIVITY_SERVICE);
            for(Network net:cm.getAllNetworks()){
                NetworkCapabilities caps=cm.getNetworkCapabilities(net);
                if(caps==null||!caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI))continue;
                LinkProperties props=cm.getLinkProperties(net);
                if(props!=null)for(LinkAddress la:props.getLinkAddresses())
                    if(local(la.getAddress()))return la.getAddress().getHostAddress();
            }
            // Includes the phone hosting a portable hotspot.
            Enumeration<NetworkInterface> interfaces=NetworkInterface.getNetworkInterfaces();
            while(interfaces.hasMoreElements()){
                NetworkInterface ni=interfaces.nextElement();
                if(!ni.isUp()||!ni.getName().matches("(wlan|ap|softap|swlan|wifi).*"))continue;
                Enumeration<InetAddress> list=ni.getInetAddresses();
                while(list.hasMoreElements()){
                    InetAddress a=list.nextElement();
                    if(local(a))return a.getHostAddress();
                }
            }
        }catch(Exception ignored){}
        return "";
    }
    private void dispatch(String fn,int id,String frame){
        packets.put(id,frame);
        activity.runOnUiThread(()->{
            if(!destroyed)web.evaluateJavascript("window."+fn+" && window."+fn+"("+id+")",v->packets.remove(id));
        });
    }
    @JavascriptInterface public String take(int id){
        String value=packets.remove(id);
        return value==null?"":value;
    }
    @JavascriptInterface public void answer(int id,String frame){
        BlockingQueue<String> q=replies.get(id);
        if(q!=null)q.offer(frame);
    }
    private void handle(Socket socket,ServerSocket server){
        int id=-sequence.incrementAndGet();
        try(Socket incoming=socket){
            if(!local(incoming.getInetAddress()))return;
            String frame=read(incoming);
            if(listener!=server)return;
            BlockingQueue<String> q=new ArrayBlockingQueue<>(1);
            replies.put(id,q);
            dispatch("nidoReceive",id,frame);
            String response=q.poll(12,TimeUnit.SECONDS);
            if(listener==server)write(incoming,response);
        }catch(Exception ignored){}finally{replies.remove(id);packets.remove(id);}
    }
    @JavascriptInterface public synchronized String listen(){
        String ip=address();
        if(listener!=null&&listener.getInetAddress().getHostAddress().equals(ip))return ip;
        pause();
        if(ip.isEmpty()||destroyed)return "";
        try{
            ServerSocket server=new ServerSocket();
            server.setReuseAddress(true);
            server.bind(new InetSocketAddress(parse(ip),PORT),4);
            listener=server;
            new Thread(()->{
                while(listener==server)try{
                    Socket socket=server.accept();
                    try{pool.execute(()->handle(socket,server));}
                    catch(RejectedExecutionException busy){socket.close();}
                }catch(IOException e){break;}
                try{server.close();}catch(IOException ignored){}
                if(listener==server)listener=null;
            },"NidoReceiver").start();
            return ip;
        }catch(IOException ignored){return "";}
    }
    @JavascriptInterface public synchronized void pause(){
        ServerSocket server=listener;
        listener=null;
        if(server!=null)try{server.close();}catch(IOException ignored){}
        for(BlockingQueue<String> q:replies.values())q.offer("");
    }
    @JavascriptInterface public void send(int id,String ip,String frame){
        if(id<1||destroyed)return;
        try{pool.execute(()->{
            String result="";
            try(Socket connection=new Socket()){
                String mine=address();
                if(mine.isEmpty())throw new IOException();
                byte[] a=parse(mine).getAddress(), b=parse(ip).getAddress();
                // Only contact a private address in the same local network.
                if(a[0]!=b[0]||a[1]!=b[1])throw new IOException();
                connection.bind(new InetSocketAddress(parse(mine),0));
                connection.connect(new InetSocketAddress(parse(ip),PORT),3500);
                write(connection,frame);
                result=read(connection);
            }catch(Exception ignored){}
            dispatch("nidoReply",id,result);
        });}catch(RejectedExecutionException busy){dispatch("nidoReply",id,"");}
    }
    @JavascriptInterface public void share(String code){
        if(!code.matches("N2-[0-9A-Z-]{25,50}"))return;
        activity.runOnUiThread(()->activity.startActivity(Intent.createChooser(
            new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,code),
            "Compartir invitación de Nido")));
    }
    void destroy(){destroyed=true;pause();pool.shutdownNow();}
}
