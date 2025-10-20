# CI/CD Assistant Chrome Extension v2

A Chrome extension that detects Continuous Integration (CI) configuration files in GitHub repositories and provides intelligent CI/CD conversion capabilities powered by AI.

## Features

### 🔍 **Comprehensive CI/CD Detection**
Automatically scans for common CI/CD configuration files, including:
- `.github/workflows` (GitHub Actions)
- `.travis.yml` (Travis CI)
- `circle.yml`, `.circleci/config.yml` (CircleCI)
- `.gitlab-ci.yml` (GitLab CI)
- `.appveyor.yml`, `appveyor.yml` (AppVeyor)
- `azure-pipelines.yml` (Azure Pipelines)
- `bitbucket-pipelines.yml` (Bitbucket Pipelines)
- `.cirrus.yml` (Cirrus CI)
- `.scrutinizer.yml` (Scrutinizer CI)
- `codeship-services.yml` (Codeship)
- `.semaphore/semaphore.yml`, `.semaphore` (Semaphore)
- `.buildkite/pipeline.yml`, `.buildkite` (Buildkite)
- `wercker.yml` (Wercker)
- `bitrise.yml` (Bitrise)
- `bamboo.yml` (Bamboo)
- `.gocd.yaml` (GoCD)
- `codemagic.yaml` (Codemagic)
- `Jenkinsfile.yml` (Jenkins)

### 🚀 **AI-Powered CI/CD Conversion**
- **Smart Platform Selection**: 
  - **Default**: Converts any detected CI/CD to GitHub Actions (industry standard)
  - **GitHub Actions detected**: Offers conversion to Travis CI as an alternative
- **LLM-Enhanced Conversion**: Uses local Ollama Gemma 3 12B model for intelligent, context-aware CI/CD configuration conversion
- **Configuration Analysis**: Automatically fetches and analyzes existing CI/CD files for accurate conversions

### 💻 **User Interface**
- **Popup Dashboard**: Click the extension icon to view detected CI services and conversion options
- **Smart Banner**: When no CI/CD is detected, displays a helpful banner suggesting CI adoption
- **Modern Manifest v3**: Built with the latest Chrome extension APIs and security best practices

## Quick Start

### Prerequisites
- Google Chrome browser
- Python 3.8+ (for the AI conversion backend)
- [Ollama](https://ollama.ai/) installed locally (for AI-powered conversions)

### Extension Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/ci-detector-extension_v2.git
   cd ci-detector-extension_v2
   ```

2. **Load the Chrome extension:**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable **Developer mode** (top right toggle)
   - Click **Load unpacked** and select the `src` directory

3. **Pin the extension** (optional but recommended):
   - Click the puzzle piece icon in Chrome's toolbar
   - Find "CI/CD Assistant" and click the pin icon

### Backend Setup (For AI Conversion Features)

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Set up Python virtual environment:**
   ```bash
   python -m venv .venv
   # On Windows:
   .venv\Scripts\activate
   # On macOS/Linux:
   source .venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install fastapi uvicorn pydantic ollama
   ```

4. **Install and run Ollama:**
   - Download from [ollama.ai](https://ollama.ai/)
   - Install the Gemma 3 12B model:
     ```bash
     ollama pull gemma3:12b
     ```

5. **Start the FastAPI server:**
   ```bash
   python main.py
   ```
   
   The API will be available at `http://localhost:5200` with interactive docs at `http://localhost:5200/docs`

## Usage

### Basic CI Detection
1. **Navigate to any GitHub repository** in your browser
2. **Click the CI/CD Assistant extension icon** in Chrome's toolbar
3. **View the results** in the popup:
   - Detected CI services are listed with their configuration files
   - If no CI is detected, you'll see a message with suggestions

### AI-Powered CI/CD Conversion
1. **Ensure the backend server is running** (see Backend Setup above)
2. **On a GitHub repository page with detected CI/CD:**
   - The extension will display conversion options in the popup
   - Click "Convert to [Platform]" to start the AI conversion process
   - The converted configuration will be displayed and can be copied

3. **Conversion Logic:**
   - **Default behavior**: Converts any detected CI/CD to GitHub Actions
   - **GitHub Actions detected**: Offers conversion to Travis CI as an alternative
   - **Multiple CI systems**: Prioritizes the most common configuration file

### Banner Notifications
- When **no CI is detected**, a banner appears at the top of GitHub pages
- Click **"Get Recommendation"** to receive AI-suggested CI configurations
- The banner can be dismissed and won't reappear for the same repository

## Architecture

### Chrome Extension (Frontend)
- **Manifest v3** compliance with modern security standards
- **Content Scripts**: Injected into GitHub pages for DOM manipulation and CI detection
- **Background Service Worker**: Handles extension lifecycle and API communication
- **Popup Interface**: User-friendly dashboard for viewing results and triggering conversions

### FastAPI Backend (AI Engine)
- **FastAPI** framework for high-performance API endpoints
- **Ollama Integration**: Local LLM for intelligent CI/CD configuration conversion
- **CORS Enabled**: Secure communication with the Chrome extension
- **RESTful API**: Clean, documented endpoints at `http://localhost:5200/docs`

### Key Components
- `ciDetection.js` - Core CI/CD detection logic
- `llm_converter.py` - AI-powered configuration conversion
- `models.py` - Pydantic data models for API communication
- `content.js` - GitHub page integration and banner management

## Project Structure

```
ci-detector-extension_v2/
├── README.md                 # Project documentation
├── backend/                  # FastAPI backend for AI conversions
│   ├── main.py              # FastAPI application entry point
│   ├── llm_converter.py     # Ollama LLM integration for CI/CD conversion
│   ├── models.py            # Pydantic data models
│   ├── .venv/               # Python virtual environment
│   └── __pycache__/         # Python cache files
└── src/                     # Chrome extension source code
    ├── manifest.json        # Extension manifest (v3)
    ├── background.js        # Background service worker
    ├── content.js           # Main content script for GitHub integration
    ├── ciDetection.js       # CI/CD detection algorithms
    ├── banner.js            # Banner notification system
    ├── utils.js             # Shared utility functions
    ├── original_content.js  # Legacy content script
    ├── icons/               # Extension icons (16px, 48px, 128px)
    ├── popup/               # Extension popup interface
    │   ├── popup.html       # Popup UI structure
    │   ├── popup.css        # Popup styling
    │   └── popup.js         # Popup interaction logic
    └── utils/               # Additional utility modules
        ├── banner.js        # Banner utility functions
        ├── ciCheck.js       # CI checking utilities
        ├── ciConfigs.js     # CI configuration definitions
        ├── ciDetection.js   # Extended detection logic
        └── utils.js         # General utilities
```

## API Endpoints

### `GET /`
Returns API information and available endpoints.

### `POST /convert-cicd`
Converts CI/CD configurations using AI.

**Request Body:**
```json
{
  "repository": {
    "owner": "username",
    "name": "repo-name", 
    "branch": "main"
  },
  "detectedServices": ["GitHub Actions", "Travis CI"],
  "existingConfigs": {
    "GitHub Actions": {
      "content": "name: CI\non: [push]\n...",
      "file_path": ".github/workflows/ci.yml"
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "converted_config": "# Converted Travis CI configuration\nlanguage: node_js\n...",
  "source_platform": "github-actions",
  "target_platform": "travis-ci",
  "message": "Successfully converted GitHub Actions to Travis CI"
}
```

## Troubleshooting

### Common Issues

**Extension not detecting CI files:**
- Ensure you're on a GitHub repository page (not a personal profile or organization page)
- Check that the repository has public access or you're logged into GitHub
- Refresh the page and try again

**Conversion feature not working:**
- Verify the backend server is running at `http://localhost:5200`
- Check that Ollama is installed and a compatible model is downloaded
- Ensure your firewall isn't blocking local connections
- Check the browser console (F12) for error messages

**Banner not appearing:**
- The banner only shows on repository pages without detected CI/CD
- Clear your browser cache and cookies for GitHub
- Disable other GitHub-related extensions temporarily

**Ollama model issues:**
- Ensure you have sufficient RAM (12GB+ recommended for Gemma 3 12B model)
- Try a smaller model if needed: `ollama pull gemma2:7b`
- Check Ollama status: `ollama list`

### Development Tips

**Testing the extension:**
1. Make changes to files in the `src/` directory
2. Go to `chrome://extensions/`
3. Click the refresh icon on the CI/CD Assistant extension
4. Test on a GitHub repository page

**Backend debugging:**
- FastAPI automatically reloads on file changes
- Check API documentation at `http://localhost:5200/docs`
- Monitor server logs in the terminal where you started `python main.py`

## Contributing

We welcome contributions! Here's how to get started:

1. **Fork the repository** and create a feature branch
2. **Follow the development setup** instructions above
3. **Make your changes** with appropriate tests
4. **Test thoroughly** on various GitHub repositories
5. **Submit a pull request** with a clear description

### Development Guidelines

- Follow existing code style and conventions
- Add comments for complex logic
- Test extension functionality on different repository types
- Ensure backend changes don't break existing API contracts
- Update documentation for new features

### Reporting Issues

Please include:
- Chrome version and OS
- Steps to reproduce the issue
- Console error messages (if any)
- Screenshots or recordings (if helpful)

## Future Enhancements

- **Multi-platform support**: Support for GitLab, Bitbucket, and other Git platforms
- **Advanced AI models**: Integration with cloud-based LLMs for enhanced conversion quality
- **Configuration validation**: Pre-conversion validation and post-conversion testing
- **Team collaboration**: Sharing and collaboration features for CI/CD configurations
- **Analytics dashboard**: Usage analytics and conversion success metrics

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Ollama](https://ollama.ai/) for local LLM capabilities
- [FastAPI](https://fastapi.tiangolo.com/) for the robust backend framework
- Chrome Extensions team for Manifest v3 APIs
- The open-source community for CI/CD detection patterns