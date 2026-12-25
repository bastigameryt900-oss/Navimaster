package shop.aurorastudios.app;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.View;
import android.view.ViewParent;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    /** Hasta aquí crece la letra con el ajuste del teléfono: más allá, los títulos y las pestañas ya no caben. */
    private static final int LETRA_MAXIMA = 130;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (getBridge() == null) return; // Sin WebView, Capacitor muestra su propio aviso.
        // Mientras llega la página, y donde ella no alcance, el mismo fondo que la pantalla de carga.
        getBridge().getWebView().setBackgroundColor(getColor(R.color.fondo));
        llegarALosBordes();
        // Después de que Capacitor coloque las barras a su manera.
        getWindow().getDecorView().post(() -> esconderLaHora(getResources().getConfiguration()));
        WebSettings ajustes = getBridge().getWebView().getSettings();
        ajustes.setTextZoom(Math.min(ajustes.getTextZoom(), LETRA_MAXIMA));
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

    @Override
    public void onConfigurationChanged(Configuration nueva) {
        super.onConfigurationChanged(nueva);
        esconderLaHora(nueva);
    }

    /** Con el teléfono acostado queda poco alto: la hora se esconde, como en el iPhone, y vuelve al deslizar desde arriba. */
    private void esconderLaHora(Configuration pantalla) {
        WindowInsetsControllerCompat barras = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        boolean acostado = pantalla.orientation == Configuration.ORIENTATION_LANDSCAPE && pantalla.screenHeightDp < 480;
        if (acostado) barras.hide(WindowInsetsCompat.Type.statusBars());
        else barras.show(WindowInsetsCompat.Type.statusBars());
    }

    /** La página ya deja sitio a la hora y a los botones; al recrearse la app, Android lo dejaría otra vez y quedaría doble. */
    private void llegarALosBordes() {
        View marco = getWindow().getDecorView();
        for (ViewParent v = getBridge().getWebView().getParent(); v instanceof View && v != marco; v = v.getParent()) {
            ((View) v).setFitsSystemWindows(false);
        }
    }
}
