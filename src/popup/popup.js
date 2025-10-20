document.addEventListener('DOMContentLoaded', function() {
    const ciServicesList = document.getElementById('ci-list'); // Fixed id to match popup.html

    // Function to update the popup UI with detected CI services
    function updateUIServices(services) {
        ciServicesList.innerHTML = ''; // Clear previous results
        if (services.length === 0) {
            ciServicesList.innerHTML = '<li>No CI services detected.</li>';
        } else {
            services.forEach(service => {
                const listItem = document.createElement('li');
                listItem.textContent = service;
                ciServicesList.appendChild(listItem);
            });
        }
    }

    // Function to fetch CI services from the content script
    function fetchCiServices() {
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'getCiServices' }, function(response) {
                if (response && response.services) {
                    updateUIServices(response.services);
                } else {
                    updateUIServices([]);
                }
            });
        });
    }

    // Fetch CI services when the popup is opened
    fetchCiServices();
});