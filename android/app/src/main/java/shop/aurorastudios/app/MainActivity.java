package shop.aurorastudios.app;

import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (getBridge() == null) return; // Sin WebView, Capacitor muestra su propio aviso.
        getBridge().addWebViewListener(
            new WebViewListener() {
                /** Con poca memoria, Android cierra la página de las apps que no se ven: se vuelve a abrir en vez de cerrar la app. */
                @Override
                public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                    if (detail.didCrash()) return false;
                    recreate();
                    return true;
                }
            }
        );
    }
}
