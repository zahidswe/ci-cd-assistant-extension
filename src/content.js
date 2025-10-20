// == Main entry point for CI Detector Extension ==
// All helpers are loaded via manifest order (utils.js, banner.js, ciDetection.js, then this file)

async function convertCICD(detectedServices) {
    try {
        // Get repository information
        const info = window.parseGitHubRepoInfo ? window.parseGitHubRepoInfo() : null;
        if (!info || !info.owner || !info.repo) {
            alert('Unable to get repository information');
            return;
        }

        // Show loading state
        const loadingMsg = document.createElement('div');
        loadingMsg.textContent = 'Converting CI/CD configuration...';
        loadingMsg.style.position = 'fixed';
        loadingMsg.style.top = '50%';
        loadingMsg.style.left = '50%';
        loadingMsg.style.transform = 'translate(-50%, -50%)';
        loadingMsg.style.padding = '20px';
        loadingMsg.style.background = '#fff';
        loadingMsg.style.color = '#333';
        loadingMsg.style.border = '2px solid #007bff';
        loadingMsg.style.borderRadius = '8px';
        loadingMsg.style.zIndex = '10000';
        loadingMsg.style.fontSize = '16px';
        loadingMsg.style.fontWeight = 'bold';
        document.body.appendChild(loadingMsg);

        // Fetch existing CI/CD configurations
        const cicdConfigs = await fetchCICDConfigurations(info, detectedServices);
        
        // Check if we actually found any configuration content
        const hasActualConfigs = Object.keys(cicdConfigs).length > 0;
        if (!hasActualConfigs) {
            document.body.removeChild(loadingMsg);
            alert('No CI/CD configuration files were found in this repository. The services may be configured elsewhere or use external configurations.');
            return;
        }
        
        // Prepare conversion request data
        const conversionData = {
            repository: {
                owner: info.owner,
                name: info.repo,
                branch: info.branch || 'main'
            },
            detectedServices: detectedServices.map(service => service.text),
            existingConfigs: cicdConfigs
        };

        // Send conversion request to API
        const response = await fetch('http://localhost:5200/convert-cicd', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(conversionData)
        });

        document.body.removeChild(loadingMsg);

        if (response.ok) {
            const result = await response.json();
            showConversionResult(result);
        } else {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.message || `Server responded with status: ${response.status}`;
            throw new Error(errorMessage);
        }

    } catch (error) {
        console.error('Error during CI/CD conversion:', error);
        
        // Remove loading message if it exists
        const loadingMsg = document.querySelector('div[style*="transform: translate(-50%, -50%)"]');
        if (loadingMsg) {
            document.body.removeChild(loadingMsg);
        }
        
        // Show detailed error message
        const errorMsg = error.message.includes('Failed to fetch') 
            ? 'Could not connect to the conversion server. Please make sure the server is running on http://localhost:5200'
            : 'Sorry, unable to convert CI/CD configuration at this time. Please try again later.';
        
        alert(errorMsg);
    }
}

async function fetchCICDConfigurations(repoInfo, detectedServices) {
    const configs = {};
    
    for (const service of detectedServices) {
        try {
            let configUrl = '';
            let configPath = '';
            
            // Handle GitHub Actions specially since it can have multiple workflow files
            if (service.text === 'GitHub Actions') {
                try {
                    // First, get the list of files in .github/workflows directory
                    const workflowsUrl = `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/contents/.github/workflows`;
                    const workflowsResponse = await fetch(workflowsUrl);
                    
                    if (workflowsResponse.ok) {
                        const workflowFiles = await workflowsResponse.json();
                        const ymlFiles = workflowFiles.filter(file => 
                            file.type === 'file' && 
                            (file.name.endsWith('.yml') || file.name.endsWith('.yaml'))
                        );
                        
                        if (ymlFiles.length > 0) {
                            // Get content of the first workflow file only
                            const firstFile = ymlFiles[0];
                            try {
                                const fileResponse = await fetch(firstFile.download_url);
                                if (fileResponse.ok) {
                                    const content = await fileResponse.text();
                                    configs[service.text] = {
                                        path: `${firstFile.path}`,
                                        content: content,
                                        fileName: firstFile.name
                                    };
                                }
                            } catch (error) {
                                console.warn(`Could not fetch workflow file ${firstFile.name}:`, error);
                            }
                        }
                    }
                } catch (error) {
                    console.warn(`Could not fetch GitHub Actions workflows:`, error);
                }
                continue; // Skip the regular file fetching logic below
            }
            
            // Determine the configuration file path based on the service
            switch (service.text) {
                case 'Travis CI':
                    configPath = '.travis.yml';
                    break;
                case 'GitLab':
                    configPath = '.gitlab-ci.yml';
                    break;
                case 'CircleCI':
                    configPath = '.circleci/config.yml';
                    break;
                case 'AppVeyor':
                    configPath = '.appveyor.yml';
                    break;
                case 'Azure Pipelines':
                    configPath = 'azure-pipelines.yml';
                    break;
                case 'Bitbucket':
                    configPath = 'bitbucket-pipelines.yml';
                    break;
                case 'Jenkins':
                    configPath = 'Jenkinsfile';
                    break;
                case 'Semaphore':
                    configPath = '.semaphore/semaphore.yml';
                    break;
                default:
                    console.log(`Unknown CI service: ${service.text}`);
                    continue; // Skip unknown services
            }
            
            // Construct GitHub API URL to fetch raw file content
            configUrl = `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/contents/${configPath}`;
            
            const response = await fetch(configUrl, {
                headers: {
                    'Accept': 'application/vnd.github.v3.raw'
                }
            });
            
            if (response.ok) {
                const configContent = await response.text();
                configs[service.text] = {
                    path: configPath,
                    content: configContent
                };
            } else {
                console.warn(`Config file not found for ${service.text}: ${configPath}`);
                // Don't add to configs if file doesn't exist
            }
        } catch (error) {
            console.warn(`Could not fetch config for ${service.text}:`, error);
            // Don't add placeholder configs - only add when we have actual content
        }
    }
    
    return configs;
}

function showConversionResult(result) {
    // Create modal to show conversion result
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    modal.style.zIndex = '10000';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';

    const modalContent = document.createElement('div');
    modalContent.style.backgroundColor = '#fff';
    modalContent.style.padding = '20px';
    modalContent.style.borderRadius = '8px';
    modalContent.style.maxWidth = '80%';
    modalContent.style.maxHeight = '80%';
    modalContent.style.overflow = 'auto';
    modalContent.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';

    const title = document.createElement('h3');
    const targetName = result.targetPlatform === 'github-actions' ? 'GitHub Actions' : 'Travis CI';
    title.textContent = `Converted to ${targetName}`;
    title.style.marginBottom = '15px';
    title.style.color = '#333';

    const description = document.createElement('p');
    description.textContent = 'Here is your converted CI/CD configuration:';
    description.style.marginBottom = '15px';
    description.style.color = '#333';

    const codeBlock = document.createElement('pre');
    codeBlock.style.backgroundColor = '#f6f8fa';
    codeBlock.style.color = '#333';
    codeBlock.style.padding = '15px';
    codeBlock.style.borderRadius = '6px';
    codeBlock.style.overflow = 'auto';
    codeBlock.style.fontSize = '14px';
    codeBlock.style.lineHeight = '1.45';
    codeBlock.style.border = '1px solid #d0d7de';
    codeBlock.textContent = result.convertedConfig || 'Configuration generated successfully!';

    const buttonContainer = document.createElement('div');
    buttonContainer.style.marginTop = '20px';
    buttonContainer.style.textAlign = 'right';

    const copyBtn = document.createElement('button');
    copyBtn.textContent = 'Copy to Clipboard';
    copyBtn.style.margin = '0 10px';
    copyBtn.style.padding = '8px 16px';
    copyBtn.style.backgroundColor = '#007bff';
    copyBtn.style.color = 'white';
    copyBtn.style.border = 'none';
    copyBtn.style.borderRadius = '4px';
    copyBtn.style.cursor = 'pointer';
    copyBtn.onclick = () => {
        navigator.clipboard.writeText(result.convertedConfig || '').then(() => {
            copyBtn.textContent = 'Copied!';
            setTimeout(() => copyBtn.textContent = 'Copy to Clipboard', 2000);
        });
    };

    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'Close';
    closeBtn.style.padding = '8px 16px';
    closeBtn.style.backgroundColor = '#6c757d';
    closeBtn.style.color = 'white';
    closeBtn.style.border = 'none';
    closeBtn.style.borderRadius = '4px';
    closeBtn.style.cursor = 'pointer';
    closeBtn.onclick = () => document.body.removeChild(modal);

    buttonContainer.appendChild(copyBtn);
    buttonContainer.appendChild(closeBtn);

    modalContent.appendChild(title);
    modalContent.appendChild(description);
    modalContent.appendChild(codeBlock);
    modalContent.appendChild(buttonContainer);
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
}

async function displayCIServicesOnPageAsync() {
    // Only run on valid GitHub repo pages
    const info = window.parseGitHubRepoInfo ? window.parseGitHubRepoInfo() : null;
    if (!info || !info.owner || !info.repo) return;
    if (typeof isInvalidRepo === 'function' && isInvalidRepo()) return;
    const services = await checkForCIServicesAsync();
    // Reuse or create the banner
    let banner = document.getElementById('ci-detector-banner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'ci-detector-banner';
        banner.style.position = 'relative';
        banner.style.width = '100%';
        window.ciDetectorBanner.style.background = '#f2f3f1'; // lighter background
        banner.style.color = '#24292f';
        banner.style.zIndex = '9999';
        banner.style.padding = '10px 0';
        banner.style.textAlign = 'center';
        banner.style.fontSize = '14px';
        banner.style.fontFamily = 'sans-serif';
        // Insert banner after GitHub header if possible, else at top of body
        const header = document.querySelector('header');
        if (header && header.parentNode) {
            header.parentNode.insertBefore(banner, header.nextSibling);
        } else {
            document.body.prepend(banner);
        }
    } else {
        // Clear previous content if reusing
        banner.textContent = '';
    }
    if(services.length > 0) {
        // Create a span for the label with special color and bigger font
        const label = document.createElement('span');
        label.textContent = 'Detected CI services:';
        label.style.color = '#FFD700';
        label.style.fontWeight = 'bold';
        label.style.fontSize = '17px';
        label.style.marginRight = '10px';
        label.style.background = 'linear-gradient(90deg,rgb(8, 114, 147) 0%,rgb(113, 113, 6) 100%)';
        label.style.backgroundClip = 'text';
        label.style.webkitTextFillColor = 'transparent';
        label.style.backgroundClip = 'text';
        label.style.textFillColor = 'transparent';
        const list = document.createElement('span');
        list.style.fontSize = '14px';
        services.forEach((service, idx) => {
            const link = document.createElement('a');
            link.textContent = service.text;
            link.href = service.url;
            link.target = '_blank';
            link.style.color = '#0a3ea8';
            link.style.textDecoration = 'underline';
            link.style.marginRight = '8px';
            list.appendChild(link);
            if (idx < services.length - 1) {
                list.appendChild(document.createTextNode('|  '));
            }
        });
        banner.textContent = '';
        banner.appendChild(label);
        banner.appendChild(list);

        // Show conversion prompt for any detected CI/CD
        const hasGitHubActions = services.some(service => service.text === 'GitHub Actions');
        const hasTravisCI = services.some(service => service.text === 'Travis CI');
        
        // Show conversion prompt
        const conversionDiv = document.createElement('div');
        conversionDiv.style.marginTop = '10px';
        conversionDiv.style.padding = '8px';
        conversionDiv.style.background = '#fff3cd';
        conversionDiv.style.border = '1px solid #ffeaa7';
        conversionDiv.style.borderRadius = '4px';
        
        const conversionMsg = document.createElement('span');
        if (hasGitHubActions) {
            conversionMsg.textContent = 'Convert your GitHub Actions to Travis CI? ';
        } else {
            conversionMsg.textContent = 'Convert your CI/CD to GitHub Actions (recommended)? ';
        }
        conversionMsg.style.fontSize = '14px';
        conversionMsg.style.fontWeight = 'bold';
        conversionMsg.style.color = '#856404';
        
        const convertBtn = document.createElement('button');
        if (hasGitHubActions) {
            convertBtn.textContent = 'Convert to Travis CI';
            convertBtn.style.backgroundColor = '#007bff';
        } else {
            convertBtn.textContent = 'Convert to GitHub Actions';
            convertBtn.style.backgroundColor = '#28a745';
        }
        convertBtn.style.margin = '0 5px';
        convertBtn.style.padding = '4px 8px';
        convertBtn.style.fontSize = '12px';
        convertBtn.style.cursor = 'pointer';
        convertBtn.style.color = 'white';
        convertBtn.style.border = 'none';
        convertBtn.style.borderRadius = '3px';
        convertBtn.onclick = () => convertCICD(services);
        
        const dismissBtn = document.createElement('button');
        dismissBtn.textContent = 'Not Now';
        dismissBtn.style.margin = '0 5px';
        dismissBtn.style.padding = '4px 8px';
        dismissBtn.style.fontSize = '12px';
        dismissBtn.style.cursor = 'pointer';
        dismissBtn.style.backgroundColor = '#6c757d';
        dismissBtn.style.color = 'white';
        dismissBtn.style.border = 'none';
        dismissBtn.style.borderRadius = '3px';
        dismissBtn.onclick = () => conversionDiv.remove();
        
        conversionDiv.appendChild(conversionMsg);
        conversionDiv.appendChild(convertBtn);
        conversionDiv.appendChild(dismissBtn);
        banner.appendChild(conversionDiv);
    }
}

// On page load, run async detection
window.addEventListener('DOMContentLoaded', displayCIServicesOnPageAsync);
// Run detection immediately in case DOMContentLoaded already fired
(async () => { await displayCIServicesOnPageAsync(); })();
// Listen for GitHub PJAX navigation events (dynamic page loads)
document.addEventListener('pjax:end', displayCIServicesOnPageAsync);

// Listen for messages from the popup to provide detected CI services (async)
if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'getCiServices') {
            checkForCIServicesAsync().then(services => sendResponse({ services }));
            return true; // Keep the message channel open for async response
        }
    });
}
