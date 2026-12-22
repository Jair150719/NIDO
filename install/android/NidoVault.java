package app.nido.pareja.local;

import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;

/** Session secrets are wrapped by Android Keystore. The account password is never stored. */
public final class NidoVault {
    private static final String ALIAS="nido.session.v1";
    private final SharedPreferences storage;

    public NidoVault(SharedPreferences storage){
        this.storage=storage;
        if(storage.getInt("format",0)!=2) clear(); // An earlier wrapped key needs password sign-in once.
    }
    private KeyStore store() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        return ks;
    }

    @JavascriptInterface public synchronized String profile(){return storage.getString("id","");}
    @JavascriptInterface public synchronized void clear(){
        storage.edit().clear().commit();
        try{store().deleteEntry(ALIAS);}catch(Exception ignored){}
    }
    private byte[] context(String id){
        return ("nido2:"+id).getBytes(StandardCharsets.UTF_8);
    }
    @JavascriptInterface public synchronized boolean remember(String id,String token){
        if(id.isEmpty()||token.length()!=44)return false;
        clear();
        try{
            KeyGenerator gen=KeyGenerator.getInstance("AES","AndroidKeyStore");
            gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setKeySize(256)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,gen.generateKey());
            cipher.updateAAD(context(id));
            byte[] wrapped=cipher.doFinal(token.getBytes(StandardCharsets.UTF_8));
            if(storage.edit().putInt("format",2).putString("id",id)
                .putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP))
                .putString("key",Base64.encodeToString(wrapped,Base64.NO_WRAP)).commit()) return true;
        }catch(Exception ignored){}
        clear();
        return false;
    }
    @JavascriptInterface public synchronized String restore(){
        if(profile().isEmpty())return "";
        try {
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE,store().getKey(ALIAS,null),
                new GCMParameterSpec(128,Base64.decode(storage.getString("iv",""),Base64.NO_WRAP)));
            cipher.updateAAD(context(profile()));
            byte[] token=cipher.doFinal(Base64.decode(storage.getString("key",""),Base64.NO_WRAP));

            return new String(token,StandardCharsets.UTF_8);
        }catch(Exception ignored){
            clear();
            return "";
        }
    }
}
