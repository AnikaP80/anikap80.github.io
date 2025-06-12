const loadingText = document.getElementById("loading");
const completeText = document.getElementById("complete");
const homeContent = document.getElementById("home");

let dots = 1;
let interval;
let doneLoading = false;

function startLoadingAnimation() {
  interval = setInterval(() => {
    dots = (dots % 3) + 1;
    loadingText.textContent = "loading " + ". ".repeat(dots).trim();

    if (doneLoading && dots === 3) {
      clearInterval(interval);
      showComplete();
    }
  }, 500);
}

function showComplete() {
  loadingText.style.display = "none";
  completeText.style.display = "block";

  setTimeout(() => {
    // Redirect to home.html after 2 seconds
    window.location.href = "pages/home.html";
  }, 2000);
}
startLoadingAnimation();

window.onload = () => {
  doneLoading = true;
};
