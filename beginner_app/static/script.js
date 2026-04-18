async function uploadData() {
    const fileInput = document.getElementById('csvFileInput');
    const statusText = document.getElementById('uploadStatus');

    if (!fileInput.files.length) {
        statusText.innerText = "Please select a CSV file first!";
        statusText.style.color = "red";
        return;
    }

    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append("file", file);

    statusText.innerText = "Uploading and analyzing... Please wait.";
    statusText.style.color = "blue";

    try {
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            statusText.innerText = result.message;
            statusText.style.color = "green";
            // Refresh analysis automatically
            fetchAnalysis();
        } else {
            statusText.innerText = "Error: " + result.detail;
            statusText.style.color = "red";
        }
    } catch (error) {
        statusText.innerText = "Network Error: " + error.message;
        statusText.style.color = "red";
    }
}

async function fetchAnalysis() {
    try {
        const response = await fetch('/analysis');
        const data = await response.json();

        document.getElementById('totalReviews').innerText = data.total_reviews;
        document.getElementById('positivePct').innerText = data.distribution.positive_pct + '%';
        document.getElementById('negativePct').innerText = data.distribution.negative_pct + '%';
        document.getElementById('neutralPct').innerText = data.distribution.neutral_pct + '%';

        const complaintList = document.getElementById('complaintList');
        complaintList.innerHTML = ''; // Clear previous

        if (data.top_complaints && data.top_complaints.length > 0) {
            data.top_complaints.forEach(item => {
                const li = document.createElement('li');
                li.innerText = `"${item.word}" - Mentioned ${item.count} times`;
                complaintList.appendChild(li);
            });
        } else {
            const li = document.createElement('li');
            li.innerText = "No complaints detected yet.";
            li.style.background = "#d1fae5";
            li.style.color = "#065f46";
            complaintList.appendChild(li);
        }
    } catch (error) {
        console.error("Failed to fetch analysis:", error);
    }
}

// Fetch analysis when the page loads
window.onload = fetchAnalysis;
