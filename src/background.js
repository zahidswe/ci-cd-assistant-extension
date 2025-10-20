const CI_FILES = [
    '.github/workflows',
    '.travis.yml',
    'circle.yml',
    '.circleci/config.yml',
    '.gitlab-ci.yml',
    '.appveyor.yml',
    'appveyor.yml',
    'azure-pipelines.yml',
    'bitbucket-pipelines.yml',
    '.cirrus.yml',
    '.scrutinizer.yml',
    'codeship-services.yml',
    '.semaphore/semaphore.yml',
    'wercker.yml',
    'bitrise.yml',
    'bamboo.yml',
    '.gocd.yaml',
    'codemagic.yaml',
    '.buildkite/pipeline.yml',
    'Jenkinsfile.yml',
];

chrome.runtime.onInstalled.addListener(() => {
    console.log('CI Detector Extension installed');
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'checkCIFiles') {
        const repoUrl = request.repoUrl;
        fetch(repoUrl)
            .then(response => response.text())
            .then(data => {
                const foundCIFiles = CI_FILES.filter(file => data.includes(file));
                sendResponse({ foundCIFiles });
            })
            .catch(error => {
                console.error('Error fetching repository:', error);
                sendResponse({ foundCIFiles: [] });
            });
        return true; // Indicates that the response will be sent asynchronously
    }
});