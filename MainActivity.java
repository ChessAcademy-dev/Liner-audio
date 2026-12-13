package com.localaudio.linermusic;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MainActivity extends Activity {
  private static final int PICK_AUDIO = 101;
  private MediaPlayer mediaPlayer;
  private TextView statusText;
  private Button playButton;
  private Uri selectedUri;

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);

    LinearLayout root = new LinearLayout(this);
    root.setOrientation(LinearLayout.VERTICAL);
    root.setGravity(Gravity.CENTER);
    root.setBackgroundColor(Color.parseColor("#111318"));
    root.setPadding(48, 48, 48, 48);

    TextView title = new TextView(this);
    title.setText("LINER AUDIO");
    title.setTextColor(Color.WHITE);
    title.setTextSize(26f);
    title.setGravity(Gravity.CENTER);

    statusText = new TextView(this);
    statusText.setText("Keine Audio-Datei gewählt");
    statusText.setTextColor(Color.parseColor("#A0A8B8"));
    statusText.setTextSize(15f);
    statusText.setGravity(Gravity.CENTER);
    statusText.setPadding(0, 24, 0, 48);

    Button pickButton = new Button(this);
    pickButton.setText("Audio auswählen");
    pickButton.setOnClickListener(v -> {
      Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
      intent.addCategory(Intent.CATEGORY_OPENABLE);
      intent.setType("audio/*");
      startActivityForResult(intent, PICK_AUDIO);
    });

    playButton = new Button(this);
    playButton.setText("Play");
    playButton.setEnabled(false);
    playButton.setOnClickListener(v -> togglePlay());

    root.addView(title);
    root.addView(statusText);
    root.addView(pickButton);
    root.addView(playButton);
    setContentView(root);
  }

  @Override
  protected void onActivityResult(int requestCode, int resultCode, Intent data) {
    super.onActivityResult(requestCode, resultCode, data);
    if (requestCode == PICK_AUDIO && resultCode == RESULT_OK && data != null && data.getData() != null) {
      selectedUri = data.getData();
      setupPlayer(selectedUri);
    }
  }

  private void setupPlayer(Uri uri) {
    releasePlayer();
    try {
      mediaPlayer = new MediaPlayer();
      mediaPlayer.setDataSource(this, uri);
      mediaPlayer.prepare();
      statusText.setText("Bereit: " + uri.getLastPathSegment());
      playButton.setEnabled(true);
      playButton.setText("Play");
    } catch (Exception e) {
      statusText.setText("Fehler beim Laden: " + e.getMessage());
      playButton.setEnabled(false);
    }
  }

  private void togglePlay() {
    if (mediaPlayer == null) return;
    if (mediaPlayer.isPlaying()) {
      mediaPlayer.pause();
      playButton.setText("Play");
    } else {
      mediaPlayer.start();
      playButton.setText("Pause");
    }
  }

  private void releasePlayer() {
    if (mediaPlayer != null) {
      mediaPlayer.release();
      mediaPlayer = null;
    }
  }

  @Override
  protected void onDestroy() {
    super.onDestroy();
    releasePlayer();
  }
}
