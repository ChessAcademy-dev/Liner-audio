package com.localaudio.linermusic;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MusicBridgePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
