document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const data = {
        username: document.getElementById("username").value,
        passwordHash: document.getElementById("password").value
    };

    fetch("http://localhost:8080/OceanViewWebApp/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
    .then(res => {
        if (!res.ok) throw new Error("Invalid credentials");
        return res.json();
    })
    .then(user => {

        // Save logged in user
        localStorage.setItem("user", JSON.stringify(user));

        // Redirect based on ROLE
        if (user.role === "ADMIN") {
            window.location.href = "dashboard.html";
        } else if (user.role === "USER") {
            window.location.href = "userDashboard.html";
        } else {
            alert("Unknown role: " + user.role);
        }

    })
    .catch(err => {
        document.getElementById("result").innerHTML = "Login failed";
        console.error(err);
    });
});