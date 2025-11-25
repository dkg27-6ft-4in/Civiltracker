var layerControl = null;

i18next
    .use(i18nextBrowserLanguageDetector)
    .init({
        fallbackLng: 'en',
        debug: true,
        resources: {
            en: {
                translation: {}
            },
            es: {
                translation: {}
            }
        }
    }, function(err, t) {
        updateContent();
    });

function updateContent() {
    document.querySelectorAll('[data-i18n]').forEach(function(element) {
        var key = element.getAttribute('data-i18n');
        element.innerHTML = i18next.t(key);
    });

    if (layerControl) {
        map.removeControl(layerControl);
    }

    var overlayMaps = {
        [i18next.t('bridges')]: layers.bridges.layer,
        [i18next.t('tunnels')]: layers.tunnels.layer,
        [i18next.t('roads')]: layers.roads.layer
    };

    layerControl = L.control.layers(baseMaps, overlayMaps).addTo(map);

    map.on('overlayadd', function(e) {
        if (e.name === i18next.t('bridges')) {
            updateMap(layers.bridges);
        } else if (e.name === i18next.t('tunnels')) {
            updateMap(layers.tunnels);
        } else if (e.name === i18next.t('roads')) {
            updateMap(layers.roads);
        }
    });
}

fetch('locales/en.json')
    .then(response => response.json())
    .then(data => {
        i18next.addResourceBundle('en', 'translation', data);
        updateContent();
    });

fetch('locales/es.json')
    .then(response => response.json())
    .then(data => {
        i18next.addResourceBundle('es', 'translation', data);
        updateContent();
    });

document.addEventListener('change', function(e) {
    if (e.target.id === 'language-switcher') {
        i18next.changeLanguage(e.target.value, function(err, t) {
            updateContent();
        });
    }
});
