console.log("userProfile.js loaded!");

function loadProfile() {
    const user = JSON.parse(localStorage.getItem("user"));

    if (!user) return;

    document.getElementById("profileUsername").value = user.username;
    document.getElementById("profilePassword").value = "";
}

function updateProfile() {
    const user = JSON.parse(localStorage.getItem("user"));
    const newPassword = document.getElementById("profilePassword").value;

    if (newPassword.trim() === "") {
        document.getElementById("profileMessage").innerText = "Enter a new password.";
        return;
    }

    const data = {
        id: user.id,
        passwordHash: newPassword
    };

    fetch(`http://localhost:8080/OceanViewWebApp/api/users/updatePassword`, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
    })
        .then(res => {
            if (!res.ok) throw Error();
            return res.text();
        })
        .then(msg => {
            document.getElementById("profileMessage").innerText = "Password updated successfully!";
        })
        .catch(() => {
            document.getElementById("profileMessage").innerText = "Failed to update profile.";
        });
}