package app.nido.pareja.local;

import android.app.Activity;
import android.os.*;
import android.net.Uri;
import android.content.*;
import android.content.pm.PackageManager;
import android.Manifest;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import android.widget.FrameLayout;
import android.util.Base64;
import java.io.*;
import java.util.Collections;

/** Only packaged pages run. Internet builds allow API and media requests to one project. */
public final class NidoActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final boolean ONLINE=!Endpoint.HOST.isEmpty();
    private WebView web;
    private NidoVault vault;
    private NidoLink link;
    private NidoAlerts alerts;

    private ValueCallback<Uri[]> selection;
    private PermissionRequest audio;
    private byte[] pending;
    private static boolean allowed(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getAuthority());
    }
    private static String mime(String path) {
        if(path.endsWith(".js"))return "application/javascript";
        if(path.endsWith(".html"))return "text/html";
        if(path.endsWith(".ttf"))return "font/ttf";
        if(path.endsWith(".css"))return "text/css";
        if(path.endsWith(".png"))return "image/png";
        if(path.endsWith(".jpg"))return "image/jpeg";
        if(path.endsWith(".svg"))return "image/svg+xml";
        return "application/octet-stream";
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        web=new WebView(this);
        // WebView does not reliably respect its own padding. Size the actual viewport
        // inside an inset-aware parent. Pre-R decor already handles adjustResize.
        FrameLayout frame=new FrameLayout(this);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view,insets)->{
                int bars=WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout();
                android.graphics.Insets safe=insets.getInsetsIgnoringVisibility(bars);
                int ime=insets.getInsets(WindowInsets.Type.ime()).bottom;
                view.setPadding(safe.left,safe.top,safe.right,Math.max(ime,safe.bottom));
                return WindowInsets.CONSUMED;
            });
        }else frame.setFitsSystemWindows(true);
        setContentView(frame);
        frame.requestApplyInsets();
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(!ONLINE);
        if(ONLINE)settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebView.setWebContentsDebuggingEnabled(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                return !allowed(request.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                Uri uri=request.getUrl();
                String path=uri.getPath();
                if(ONLINE && !request.isForMainFrame() && "https".equals(uri.getScheme())
                   && Endpoint.HOST.equals(uri.getAuthority()) && path!=null
                   && (path.startsWith("/auth/v1/")||path.startsWith("/rest/v1/")||
                       path.startsWith("/storage/v1/")||path.startsWith("/realtime/v1/")))return null;
                if(allowed(uri) && path!=null && path.startsWith("/") && !path.contains("..")){
                    if(path.equals("/"))path="/index.html";
                    try{
                        InputStream input=getAssets().open("www"+path);
                        return new WebResourceResponse(mime(path),null,200,"OK",
                              Collections.singletonMap("Cache-Control","no-store"),input);
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> result,FileChooserParams params){
                if(selection!=null)selection.onReceiveValue(null);
                selection=result;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
                startActivityForResult(pick,10);
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request){
                if(!allowed(request.getOrigin()) || request.getResources().length!=1 ||
                   !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(request.getResources()[0])||audio!=null){
                    request.deny();return;
                }
                if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                else{
                    audio=request;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},11);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request){if(request==audio)audio=null;}
        });
        web.addJavascriptInterface(new DocumentSaver(),"NidoFiles");
        vault=new NidoVault(getSharedPreferences("session",MODE_PRIVATE));
        web.addJavascriptInterface(vault,"NidoVault");
        alerts=new NidoAlerts(this,web);
        alerts.receive(getIntent());
        web.addJavascriptInterface(alerts,"NidoAlerts");
        if(!ONLINE){
            link=new NidoLink(this,web);
            web.addJavascriptInterface(link,"NidoLink");
        }else web.addJavascriptInterface(new Object(){
            // Only predefined project pages can be opened, always in the external browser.
            @JavascriptInterface public void setup(int step){
                String[] pages={"auth/providers","auth/users","sql/new"};
                if(step<0||step>=pages.length)return;
                String project=Endpoint.HOST.split("[.]")[0];
                Uri page=Uri.parse("https://supabase.com/dashboard/project/"+project+"/"+pages[step]);
                runOnUiThread(()->{
                    try{startActivity(new Intent(Intent.ACTION_VIEW,page));}
                    catch(ActivityNotFoundException e){Toast.makeText(NidoActivity.this,"Abre Supabase en un navegador.",Toast.LENGTH_LONG).show();}
                });
            }
            @JavascriptInterface public boolean copyInstallation(){
                try(InputStream in=getAssets().open("setup.sql");ByteArrayOutputStream out=new ByteArrayOutputStream()){
                    byte[] buffer=new byte[4096];
                    int n;
                    while((n=in.read(buffer))!=-1)out.write(buffer,0,n);
                    ClipboardManager clipboard=getSystemService(ClipboardManager.class);
                    clipboard.setPrimaryClip(ClipData.newPlainText("Nido para dos",out.toString("UTF-8")));
                    return true;
                }catch(Exception ignored){return false;}
            }
            @JavascriptInterface public void share(String code){
                if(code==null||!code.matches("[0-9a-f]{32}"))return;
                runOnUiThread(()->startActivity(Intent.createChooser(
                    new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,code),
                    "Compartir código de Nido")));
            }
        },"NidoInvite");
        web.loadUrl("https://"+HOST+"/");
    }
    public final class DocumentSaver {
        @JavascriptInterface public void print(String html){
            if(html==null||html.length()>2000000)return;
            runOnUiThread(()->{
                WebView report=new WebView(NidoActivity.this);
                report.getSettings().setAllowFileAccess(false);
                report.getSettings().setAllowContentAccess(false);
                report.getSettings().setBlockNetworkLoads(true);
                report.setWebViewClient(new WebViewClient(){
                    @Override public void onPageFinished(WebView v,String url){
                        android.print.PrintManager printer=(android.print.PrintManager)getSystemService(PRINT_SERVICE);
                        printer.print("Nido",v.createPrintDocumentAdapter("Nido"),null);
                    }
                });
                report.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);
            });
        }
        @JavascriptInterface public void save(String format,String data){
            if(data==null||data.length()>42000000)return;
            final String type;
            if("csv".equals(format))type="text/csv";
            else if("json".equals(format))type="application/json";
            else if("jpg".equals(format))type="image/jpeg";
            else if("pdf".equals(format))type="application/pdf";
            else return;
            runOnUiThread(()->{
                if(pending!=null)return;
                try{
                    pending=Base64.decode(data,Base64.DEFAULT);
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                       .addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE,"Nido."+format),12);
                }catch(Exception e){pending=null;error();}
            });
        }
    }
    private void error(){Toast.makeText(this,"No se pudo guardar el archivo",Toast.LENGTH_SHORT).show();}
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        alerts.receive(intent);
        alerts.changed();
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] result){
        if(code==13){alerts.changed();return;}
        if(code==11&&audio!=null){
            if(result.length>0&&result[0]==PackageManager.PERMISSION_GRANTED)
                audio.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else audio.deny();
            audio=null;
        }
    }
    @Override public void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==10&&selection!=null){
            Uri[] values=null;
            if(result==RESULT_OK&&data!=null){
                ClipData clip=data.getClipData();
                if(clip!=null){
                    values=new Uri[Math.min(clip.getItemCount(),6)];
                    for(int i=0;i<values.length;i++)values[i]=clip.getItemAt(i).getUri();
                }else if(data.getData()!=null)values=new Uri[]{data.getData()};
                if(values!=null)for(Uri uri:values)if(!"content".equals(uri.getScheme())){values=null;break;}
            }
            selection.onReceiveValue(values);selection=null;
        }else if(code==12&&pending!=null){
            if(result==RESULT_OK&&data!=null&&data.getData()!=null){
                try(OutputStream out=getContentResolver().openOutputStream(data.getData())){out.write(pending);}
                catch(Exception e){error();}
            }
            pending=null;
        }
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.nidoBack ? window.nidoBack() : false",val->{if(!"true".equals(val))moveTaskToBack(true);});
    }
    @Override protected void onPause(){super.onPause();web.onPause();}
    @Override protected void onStop(){
        if(link!=null)link.pause();
        super.onStop();
    }
    @Override protected void onResume(){
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.dispatchEvent(new Event('nido-resume'))",null);
    }
    @Override protected void onDestroy(){if(link!=null)link.destroy();web.destroy();super.onDestroy();}
}
