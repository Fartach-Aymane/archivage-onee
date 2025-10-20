import React, { useState, useEffect } from 'react';
import { Upload, Download, Trash2, Plus, Search, FolderOpen, File } from 'lucide-react';

// IndexedDB helper functions
const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ONEE_Archivage', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('documents')) {
        db.createObjectStore('documents', { keyPath: 'id' });
      }
    };
  });
};

const getDocuments = async () => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('documents', 'readonly');
    const store = transaction.objectStore('documents');
    const request = store.getAll();
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

const saveDocument = async (doc) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('documents', 'readwrite');
    const store = transaction.objectStore('documents');
    const request = store.add(doc);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

const deleteDocument = async (id) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('documents', 'readwrite');
    const store = transaction.objectStore('documents');
    const request = store.delete(id);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

export default function ArchivageApp() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('onee_categories');
    return saved ? JSON.parse(saved) : ['Factures', 'Contrats', 'Rapports', 'Autres'];
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [newCategory, setNewCategory] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);

  // Charger les documents au démarrage
  useEffect(() => {
    const loadDocuments = async () => {
      try {
        const docs = await getDocuments();
        setDocuments(docs);
      } catch (error) {
        console.error('Erreur lors du chargement:', error);
      }
      setLoading(false);
    };
    loadDocuments();
  }, []);

  // Sauvegarder les catégories
  useEffect(() => {
    localStorage.setItem('onee_categories', JSON.stringify(categories));
  }, [categories]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const newDoc = {
          id: Date.now(),
          name: file.name,
          category: selectedCategory === 'Tous' ? 'Autres' : selectedCategory,
          date: new Date().toLocaleDateString('fr-FR'),
          size: (file.size / 1024).toFixed(2) + ' KB',
          fileData: event.target.result
        };
        
        try {
          await saveDocument(newDoc);
          setDocuments([...documents, newDoc]);
        } catch (error) {
          alert('Erreur lors de l\'enregistrement du document');
          console.error(error);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory)) {
      setCategories([...categories, newCategory]);
      setNewCategory('');
      setShowNewCategory(false);
    }
  };

  const handleDeleteDocument = async (id) => {
    try {
      await deleteDocument(id);
      setDocuments(documents.filter(doc => doc.id !== id));
    } catch (error) {
      alert('Erreur lors de la suppression');
      console.error(error);
    }
  };

  const handleDownloadDocument = (doc) => {
    const link = document.createElement('a');
    link.href = doc.fileData;
    link.download = doc.name;
    link.click();
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Tous' || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const stats = {
    total: documents.length,
    byCategory: categories.reduce((acc, cat) => ({
      ...acc,
      [cat]: documents.filter(d => d.category === cat).length
    }), {})
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
        <p>Chargement des documents...</p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="header">
        <div className="container">
          <div className="header-content">
            <FolderOpen size={32} />
            <div>
              <div className="header-title">Archivage ONEE</div>
              <div className="header-subtitle">Gestion centralisée des documents</div>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        {/* Stats */}
        <div className="grid grid-4">
          <div className="stat-card">
            <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Total Documents</p>
            <p className="stat-value">{stats.total}</p>
          </div>
          {categories.map(cat => (
            <div key={cat} className="stat-card">
              <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>{cat}</p>
              <p className="stat-value" style={{ color: '#16a34a' }}>
                {stats.byCategory[cat] || 0}
              </p>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '2rem' }} className="lg-grid">
          {/* Sidebar */}
          <div>
            <div className="card">
              <h2 className="sidebar-title">Catégories</h2>
              
              <button
                onClick={() => setSelectedCategory('Tous')}
                className={`category-button ${selectedCategory === 'Tous' ? 'active' : ''}`}
              >
                Tous ({stats.total})
              </button>

              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`category-button ${selectedCategory === cat ? 'active' : ''}`}
                >
                  {cat} ({stats.byCategory[cat] || 0})
                </button>
              ))}

              {/* Add Category */}
              {showNewCategory ? (
                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Nom catégorie"
                    className="input"
                  />
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={handleAddCategory}
                      className="button button-success"
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      Ajouter
                    </button>
                    <button
                      onClick={() => {
                        setShowNewCategory(false);
                        setNewCategory('');
                      }}
                      className="button button-secondary"
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowNewCategory(true)}
                  className="button button-primary"
                  style={{ width: '100%', marginTop: '1rem', justifyContent: 'center' }}
                >
                  <Plus size={18} /> Nouvelle
                </button>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div>
            {/* Upload Section */}
            <div className="card">
              <label className="upload-area">
                <div>
                  <Upload size={32} style={{ margin: '0 auto 0.5rem', color: '#2563eb' }} />
                  <p style={{ fontWeight: '600', color: '#374151' }}>Importer un document</p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>Cliquez pour sélectionner un fichier</p>
                </div>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.png"
                />
              </label>
            </div>

            {/* Search and Filter */}
            <div className="search-container">
              <div style={{ position: 'relative' }}>
                <Search 
                  size={20} 
                  style={{ 
                    position: 'absolute', 
                    left: '0.75rem', 
                    top: '0.75rem',
                    color: '#9ca3af'
                  }} 
                />
                <input
                  type="text"
                  placeholder="Rechercher un document..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            {/* Documents List */}
            <div>
              {filteredDocuments.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                  <File size={48} style={{ margin: '0 auto 1rem', color: '#9ca3af' }} />
                  <p style={{ color: '#6b7280', fontSize: '1.125rem' }}>Aucun document trouvé</p>
                </div>
              ) : (
                filteredDocuments.map(doc => (
                  <div key={doc.id} className="document-item">
                    <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                      <div className="document-icon">
                        <File style={{ color: '#2563eb' }} size={24} />
                      </div>
                      <div className="document-info">
                        <p className="document-name">{doc.name}</p>
                        <div className="document-meta">
                          <span>Catégorie: <strong>{doc.category}</strong></span>
                          <span>•</span>
                          <span>Date: {doc.date}</span>
                          <span>•</span>
                          <span>Taille: {doc.size}</span>
                        </div>
                      </div>
                    </div>
                    <div className="document-actions">
                      <button
                        onClick={() => handleDownloadDocument(doc)}
                        className="button button-success button-icon"
                        title="Télécharger"
                      >
                        <Download size={20} />
                      </button>
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="button button-danger button-icon"
                        title="Supprimer"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}