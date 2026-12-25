package shop.aurorastudios.app;

import android.os.Bundle;
import android.view.View;
import android.view.ViewParent;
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
        llegarALosBordes();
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

    /** La página ya deja sitio a la hora y a los botones; al recrearse la app, Android lo dejaría otra vez y quedaría doble. */
    private void llegarALosBordes() {
        View marco = getWindow().getDecorView();
        for (ViewParent v = getBridge().getWebView().getParent(); v instanceof View && v != marco; v = v.getParent()) {
            ((View) v).setFitsSystemWindows(false);
        }
    }
}
