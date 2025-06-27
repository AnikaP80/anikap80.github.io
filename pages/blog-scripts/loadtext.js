const subposts = [
        { id: "ros2-setup", folder: "wibble" },
        { id: "perception-testing", folder: "wibble" },
        { id: "week-1-overview", folder: "weather" },
        { id: "introduction", folder: "weather"},
        { id: "basics", folder: "weather"},
        { id: "fronts", folder: "weather"},
        { id: "temp", folder: "weather"}
    ];

    subposts.forEach(({id, folder}) => {
        fetch(`blog-posts/${folder}/${id}.md`)
            .then(response => response.ok ? response.text() : Promise.reject("File not found"))
            .then(text => {
            document.getElementById(`${folder}-${id}-content`).innerHTML = marked.parse(text);
            })
            .catch(err => {
            document.getElementById(`${folder}-${id}-content`).textContent = "[Content missing]";
            });
    });