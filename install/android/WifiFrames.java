package app.nido.pareja.local;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;

final class WifiFrames {
    static final int MAX=16*1024*1024;
    static boolean local(InetAddress a){
        return a instanceof Inet4Address && a.isSiteLocalAddress() && !a.isLoopbackAddress();
    }
    static InetAddress parse(String ip)throws IOException{
        if(!ip.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}"))throw new IOException();
        String[] fields=ip.split("\\.");
        byte[] bytes=new byte[4];
        for(int i=0;i<4;i++){
            int n=Integer.parseInt(fields[i]);
            if(n>255)throw new IOException();
            bytes[i]=(byte)n;
        }
        InetAddress addr=InetAddress.getByAddress(bytes);
        if(!local(addr))throw new IOException();
        return addr;
    }
    static String read(Socket socket)throws IOException{
        socket.setSoTimeout(12000);
        DataInputStream in=new DataInputStream(socket.getInputStream());
        int size=in.readInt();
        if(size<1||size>MAX)throw new IOException();
        byte[] data=new byte[size];
        in.readFully(data);
        String frame=new String(data,StandardCharsets.US_ASCII);
        if(!frame.startsWith("N2."))throw new IOException();
        return frame;
    }
    static void write(Socket socket,String frame)throws IOException{
        if(frame==null||!frame.startsWith("N2.")||frame.length()>MAX)throw new IOException();
        DataOutputStream out=new DataOutputStream(socket.getOutputStream());
        out.writeInt(frame.length());
        out.write(frame.getBytes(StandardCharsets.US_ASCII));
        out.flush();
    }
}
