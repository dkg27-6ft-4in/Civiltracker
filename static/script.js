if (!sessionStorage.getItem('loggedInUser')) {
    window.location.href = 'login.html';
}

document.getElementById('logout-button').addEventListener('click', function() {
    sessionStorage.removeItem('loggedInUser');
    window.location.href = 'login.html';
});

var map = L.map('map').setView([40.7128, -74.0060], 13);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

function getIcon(type) {
    var iconUrl;
    switch (type) {
        case 'bridge':
            iconUrl = 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png';
            break;
        case 'tunnel':
            iconUrl = 'http://maps.google.com/mapfiles/ms/icons/green-dot.png';
            break;
        case 'road':
            iconUrl = 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
            break;
        default:
            iconUrl = 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png';
    }
    return new L.Icon({
        iconUrl: iconUrl
    });
}

var markers = L.markerClusterGroup();
map.addLayer(markers);

function fetchInfrastructureData(searchTerm, filterType) {
    var url = new URL('http://127.0.0.1:5000/infrastructure');
    if (searchTerm) {
        url.searchParams.append('name', searchTerm);
    }
    if (filterType && filterType !== 'all') {
        url.searchParams.append('type', filterType);
    }

    fetch(url)
        .then(response => response.json())
        .then(data => {
            markers.clearLayers();
            data.forEach(item => {
                var popupContent = `<b>${item.name}</b><br>${item.type}<br>${item.description || ''}<br>
                    <button id="edit-${item.id}">Edit</button>
                    <button id="delete-${item.id}">Delete</button>`;
                var marker = L.marker([item.latitude, item.longitude], { icon: getIcon(item.type) })
                    .bindPopup(popupContent);
                markers.addLayer(marker);
            });
        });
}

document.getElementById('search-input').addEventListener('input', function(e) {
    var searchTerm = e.target.value;
    var filterType = document.getElementById('filter-select').value;
    fetchInfrastructureData(searchTerm, filterType);
});

document.getElementById('filter-select').addEventListener('change', function(e) {
    var filterType = e.target.value;
    var searchTerm = document.getElementById('search-input').value;
    fetchInfrastructureData(searchTerm, filterType);
});

fetchInfrastructureData();

document.getElementById('add-infrastructure-form').addEventListener('submit', function(e) {
    e.preventDefault();

    var form = e.target;
    var formData = new FormData(form);
    var id = document.getElementById('infrastructure-id').value;

    var url = 'http://127.0.0.1:5000/infrastructure';
    var method = 'POST';
    if (id) {
        url += '/' + id;
        method = 'PUT';
    }

    fetch(url, {
        method: method,
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            fetchInfrastructureData();
            document.getElementById('add-infrastructure-form').reset();
        } else {
            alert(JSON.stringify(data.errors));
        }
    })
    .catch(error => {
        console.error('Error:', error);
    });
});

map.on('click', function(e) {
    var target = e.originalEvent.target;
    if (target.tagName === 'BUTTON') {
        var id = target.id.split('-')[1];
        if (target.id.startsWith('delete-')) {
            fetch('http://127.0.0.1:5000/infrastructure/' + id, {
                method: 'DELETE'
            })
            .then(response => response.json())
            .then(data => {
                fetchInfrastructureData();
            });
        } else if (target.id.startsWith('edit-')) {
            fetch('http://127.0.0.1:5000/infrastructure/' + id)
            .then(response => response.json())
            .then(data => {
                document.getElementById('name').value = data.name;
                document.getElementById('type').value = data.type;
                document.getElementById('latitude').value = data.latitude;
                document.getElementById('longitude').value = data.longitude;
                document.getElementById('description').value = data.description || '';
                document.getElementById('infrastructure-id').value = data.id;
            });
        }
    }
});



document.getElementById('find-me').addEventListener('click', function() {
    navigator.geolocation.getCurrentPosition(function(position) {
        var lat = position.coords.latitude;
        var lon = position.coords.longitude;
        map.setView([lat, lon], 13);
    });
});


