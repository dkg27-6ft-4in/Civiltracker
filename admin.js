document.addEventListener('DOMContentLoaded', function() {
    if (sessionStorage.getItem('isAdmin') !== 'true') {
        alert('You are not authorized to view this page.');
        window.location.href = 'login.html';
        return;
    }

    var users = JSON.parse(localStorage.getItem('users')) || [];
    var tableBody = document.querySelector('#user-table tbody');

    users.forEach(user => {
        var row = tableBody.insertRow();
        var usernameCell = row.insertCell();
        var passwordCell = row.insertCell();

        usernameCell.textContent = user.username;
        passwordCell.textContent = user.password;
    });
});
