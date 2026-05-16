package com.vedicmeet.consultant;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.AsyncTask;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class ImageUtils {
    public interface ImageDownloadCallback {
        void onImageDownloaded(Bitmap bitmap);
        void onError(Exception e);
    }

    public static void downloadImage(String imageUrl, ImageDownloadCallback callback) {
        new AsyncTask<String, Void, Bitmap>() {
            private Exception exception = null;

            @Override
            protected Bitmap doInBackground(String... params) {
                try {
                    URL url = new URL(params[0]);
                    HttpURLConnection connection = (HttpURLConnection) url.openConnection();
                    connection.setDoInput(true);
                    connection.connect();
                    InputStream input = connection.getInputStream();
                    return BitmapFactory.decodeStream(input);
                } catch (Exception e) {
                    this.exception = e;
                    return null;
                }
            }

            @Override
            protected void onPostExecute(Bitmap result) {
                if (result != null) {
                    callback.onImageDownloaded(result);
                } else {
                    callback.onError(exception);
                }
            }
        }.execute(imageUrl);
    }
} 