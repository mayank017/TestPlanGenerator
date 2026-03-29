import React, { useState } from 'react';
import { UploadCloud, Settings, FileText, ChevronRight, Loader2, Sparkles, CheckCircle, Download, Activity } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function App() {
  const [activeTab, setActiveTab] = useState(1);
  const [apiKey, setApiKey] = useState(localStorage.getItem('groqApiKey') || '');
  const [llmName, setLlmName] = useState(localStorage.getItem('groqLlmName') || 'llama3-8b-8192');
  
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null); // 'success' | 'error' | null
  const [connectionMessage, setConnectionMessage] = useState('');
  
  const [setupComplete, setSetupComplete] = useState(false);

  const [pdfFile, setPdfFile] = useState(null);
  const [generating, setGenerating] = useState(false);
  
  const [testPlanMarkdown, setTestPlanMarkdown] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const testConnection = async (e) => {
    e.preventDefault();
    if (!apiKey || !llmName) return;
    
    setTestingConnection(true);
    setConnectionStatus(null);
    setConnectionMessage('');
    setErrorMsg('');
    
    try {
      const res = await fetch('http://localhost:3001/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, model: llmName })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setConnectionStatus('success');
        setConnectionMessage('Connection successful!');
        localStorage.setItem('groqApiKey', apiKey);
        localStorage.setItem('groqLlmName', llmName);
      } else {
        setConnectionStatus('error');
        setConnectionMessage(data.error || 'Connection failed.');
      }
    } catch (err) {
      setConnectionStatus('error');
      setConnectionMessage('Failed to reach backend server.');
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSetupComplete = (e) => {
    e.preventDefault();
    if (apiKey && llmName && connectionStatus === 'success') {
      setSetupComplete(true);
      setActiveTab(2);
    }
  };

  const handlePdfUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      setPdfFile(e.target.files[0]);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!pdfFile || !apiKey || !llmName) {
      setErrorMsg('Missing required configurations or PDF file.');
      return;
    }

    setGenerating(true);
    setErrorMsg('');
    
    try {
      const formData = new FormData();
      formData.append('apiKey', apiKey);
      formData.append('model', llmName);
      formData.append('pdfFile', pdfFile);

      const res = await fetch('http://localhost:3001/api/generate-plan', {
        method: 'POST',
        body: formData
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setTestPlanMarkdown(data.testPlanMarkdown);
        setActiveTab(3);
      } else {
        setErrorMsg(data.error || 'Failed to generate test plan. Ensure valid API key and model limits.');
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred contacting the server.');
    } finally {
      setGenerating(false);
    }
  };

  const attemptDownload = () => {
    if (!testPlanMarkdown) return;
    const blob = new Blob([testPlanMarkdown], { type: 'text/markdown' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `Test_Plan_${Date.now()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(href);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl flex flex-col min-h-screen">
      <header className="mb-10 text-center animate-slip-up">
        <div className="inline-flex items-center justify-center space-x-3 mb-4">
          <div className="p-3 bg-primary-500/20 rounded-2xl border border-primary-500/30 text-primary-400">
            <Sparkles size={28} className="animate-pulse" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            LLM Test Planner Agent
          </h1>
        </div>
        <p className="text-white/50 text-lg max-w-xl mx-auto">
          Upload any PDF PRD to instantly generate standard test plans using lightning-fast Groq intelligence.
        </p>
      </header>

      {/* 3 Tabs Navigation Bar */}
      <div className="flex justify-center mb-10 w-full animate-slip-up" style={{ animationDelay: '0.1s' }}>
        <div className="glass-panel px-2 py-2 inline-flex items-center rounded-2xl space-x-1 border border-white/5">
          <button 
            disabled={activeTab === 1}
            onClick={() => setActiveTab(1)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center space-x-2 ${activeTab === 1 ? 'bg-primary-500/20 text-primary-400' : 'text-white/40 hover:text-white'}`}
          >
            <Settings size={16} /> <span>1. Groq Setup</span>
          </button>
          
          <ChevronRight className="text-white/20" size={16} />
          
          <button 
            disabled={!setupComplete && activeTab !== 2}
            onClick={() => setupComplete && setActiveTab(2)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center space-x-2 ${activeTab === 2 ? 'bg-primary-500/20 text-primary-400' : (!setupComplete ? 'text-white/20 cursor-not-allowed hidden md:flex' : 'text-white/40 hover:text-white')}`}
          >
            <UploadCloud size={16} /> <span>2. PRD Upload</span>
          </button>
          
          <ChevronRight className="text-white/20 hidden md:flex" size={16} />
          
          <button 
            disabled={!testPlanMarkdown}
            onClick={() => testPlanMarkdown && setActiveTab(3)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center space-x-2 ${activeTab === 3 ? 'bg-primary-500/20 text-primary-400' : (!testPlanMarkdown ? 'text-white/20 cursor-not-allowed hidden md:flex' : 'text-white/40 hover:text-white')}`}
          >
            <FileText size={16} /> <span>3. Test Plan Output</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-start pb-10 w-full">
        {errorMsg && (
          <div className="max-w-xl mx-auto mb-6 bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-xl text-sm animate-slip-up">
            {errorMsg}
          </div>
        )}

        {/* Tab 1: Groq Setup */}
        {activeTab === 1 && (
          <div className="max-w-xl w-full mx-auto glass-panel p-8 animate-slip-up">
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Groq Integration Setup</h2>
                <p className="text-sm text-white/50 mt-1">Provide your API key and target LLM name.</p>
              </div>
              <Settings className="text-primary-400" size={24} />
            </div>

            <form onSubmit={handleSetupComplete} className="space-y-6">
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-white/70 ml-1 mb-1 block">Groq API Key</label>
                  <input 
                    type="password" 
                    placeholder="gsk_..."
                    required
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setConnectionStatus(null);
                    }}
                    className="glass-input w-full"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-white/70 ml-1 mb-1 block">LLM Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. llama3-8b-8192"
                    required
                    value={llmName}
                    onChange={(e) => {
                      setLlmName(e.target.value);
                      setConnectionStatus(null);
                    }}
                    className="glass-input w-full"
                  />
                  <p className="text-xs text-white/40 ml-1 mt-2">Example: `llama3-70b-8192`, `mixtral-8x7b-32768`</p>
                </div>

                <button 
                  type="button"
                  onClick={testConnection}
                  disabled={!apiKey || !llmName || testingConnection}
                  className="w-full bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 px-4 py-3 rounded-xl text-white font-medium transition-all flex justify-center items-center space-x-2"
                >
                  {testingConnection ? <Loader2 className="animate-spin w-5 h-5"/> : <Activity size={18} />}
                  <span>Test Connection</span>
                </button>
              </div>

              {connectionStatus && (
                <div className={`p-4 rounded-xl border flex items-center space-x-3 animate-slip-up ${connectionStatus === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                  {connectionStatus === 'success' ? <CheckCircle size={20} /> : <div className="w-5 h-5 flex items-center justify-center rounded-full bg-red-500/20"><span className="text-xs font-bold leading-none">!</span></div>}
                  <span className="text-sm font-medium">{connectionMessage}</span>
                </div>
              )}

              <div className="pt-4 border-t border-white/10">
                <button 
                  type="submit" 
                  disabled={connectionStatus !== 'success'}
                  className="w-full btn-primary flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle size={18} /> <span>Save & Proceed to Upload</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tab 2: PDF Upload */}
        {activeTab === 2 && (
          <div className="max-w-xl w-full mx-auto glass-panel p-8 animate-slip-up">
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Upload PRD</h2>
                <p className="text-sm text-white/50 mt-1">Target Model: <span className="text-primary-400 font-medium">{llmName}</span></p>
              </div>
            </div>

            <form onSubmit={handleGenerate} className="space-y-6">
              <div className="space-y-2">
                <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-white/10 border-dashed rounded-xl cursor-pointer hover:bg-white/5 hover:border-primary-500/50 transition-all bg-black/20">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6 text-white/50">
                    <UploadCloud className={`w-10 h-10 mb-3 ${pdfFile ? 'text-primary-400' : 'text-white/30'}`} />
                    {!pdfFile ? (
                      <>
                        <p className="text-sm"><span className="font-semibold text-white">Click to upload</span> explicitly PDF files</p>
                        <p className="text-xs mt-1 text-white/40">No limits—sent fully into {llmName}'s context window</p>
                      </>
                    ) : (
                      <div className="text-center">
                        <p className="font-medium text-white mb-1">File Attached</p>
                        <span className="text-xs text-primary-900 mt-2 font-medium bg-primary-400 px-3 py-1 rounded-full">{pdfFile.name}</span>
                      </div>
                    )}
                  </div>
                  <input type="file" accept=".pdf" className="hidden" onChange={handlePdfUpload} required />
                </label>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-between">
                <button 
                  type="button" 
                  onClick={() => setActiveTab(1)}
                  className="btn-secondary text-sm"
                >
                  Back
                </button>
                <button 
                  type="submit" 
                  disabled={!pdfFile || generating}
                  className="btn-primary flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed ml-auto"
                >
                  {generating ? (
                    <><Loader2 className="animate-spin w-5 h-5" /> <span>Consulting LLM...</span></>
                  ) : (
                    <><span>Generate Test Plan</span> <Sparkles size={16} /></>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tab 3: Generated Plan */}
        {activeTab === 3 && (
          <div className="w-full mx-auto glass-panel p-6 md:p-10 animate-slip-up flex flex-col min-h-[60vh]">
            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-primary-400 to-emerald-300 bg-clip-text text-transparent">Generated Test Plan</h2>
                <p className="text-white/50 mt-1 flex items-center space-x-2 text-sm">
                  <Sparkles size={14}/> <span>Generated successfully by {llmName}</span>
                </p>
              </div>
              <div className="flex space-x-3">
                <button 
                  onClick={() => {
                    setTestPlanMarkdown('');
                    setPdfFile(null);
                    setActiveTab(2);
                  }}
                  className="btn-secondary text-sm hidden md:block"
                >
                  Start Over
                </button>
                <button 
                  onClick={attemptDownload}
                  className="btn-primary text-sm flex items-center space-x-2 px-4 py-2"
                >
                  <Download size={16} /> <span>Download .md</span>
                </button>
              </div>
            </div>

            <div className="flex-1 bg-white/5 border border-white/10 rounded-xl p-6 overflow-y-auto w-full prose prose-invert prose-primary max-w-none prose-table:min-w-full prose-th:bg-white/5 prose-td:border-white/10 prose-th:border-white/10 text-white/80">
              {testPlanMarkdown ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {testPlanMarkdown}
                </ReactMarkdown>
              ) : (
                <div className="h-full flex items-center justify-center text-white/30 italic">No output generated yet...</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
