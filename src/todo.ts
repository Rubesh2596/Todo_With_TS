// --- 1. TYPE DEFINITIONS ---

// An interface defines the "shape" of an object.
// Here, we're ensuring every task object has these specific properties with the correct types.
interface Task {
  id: number;
  text: string;
  completed: boolean;
  project: string;
  dueDate: string | null;
  notes: string;
  priority: 'low' | 'medium' | 'high'; // This is a Union Type for specific strings
  tags: string[];
}

interface StreakData {
  count: number;
  lastCompletionDate: string | null;
}

// Type Aliases for clarity and reusability.
type ToastType = 'info' | 'success' | 'error';
type FilterType = 'all' | 'pending' | 'completed' | 'today';

// We extend the global Window interface to let TypeScript know about
// the non-standard `webkitSpeechRecognition` property for browser compatibility.
interface Window {
  SpeechRecognition: any;
  webkitSpeechRecognition: any;
}


// --- SCRIPT.TS ---

document.addEventListener('DOMContentLoaded', () => {

  // --- 2. TO-DO APP LOGIC ---

  // DOM Element Selection (with Type Assertions)
  // We use `as HTML...Element` to tell TypeScript the specific type of the element.
  // The `| null` means the variable can be that type OR null if the element isn't found.
  const taskForm = document.getElementById('task-form') as HTMLFormElement | null;
  const taskInput = document.getElementById('task-input') as HTMLInputElement | null;
  const taskList = document.getElementById('task-list') as HTMLUListElement | null;
  const hologramContainer = document.getElementById('hologram-container') as HTMLDivElement | null;
  const projectForm = document.getElementById('project-form') as HTMLFormElement | null;
  const projectInput = document.getElementById('project-input') as HTMLInputElement | null;
  const projectList = document.getElementById('project-list') as HTMLUListElement | null;
  const filterLinks = document.getElementById('filters') as HTMLDivElement | null;
  const searchInput = document.getElementById('search-input') as HTMLInputElement | null;
  const currentViewTitle = document.getElementById('current-view-title') as HTMLElement | null;
  const editModal = document.getElementById('edit-modal') as HTMLDivElement | null;
  const toastContainer = document.getElementById('toast-container') as HTMLDivElement | null;
  const voiceCommandBtn = document.getElementById('voice-command-btn') as HTMLButtonElement | null;
  const exportBtn = document.getElementById('export-btn') as HTMLButtonElement | null;

  // State Management with strong typing
  let tasks: Task[] = JSON.parse(localStorage.getItem('tasks') || '[]');
  let projects: string[] = JSON.parse(localStorage.getItem('projects') || '["General"]');
  let streakData: StreakData = JSON.parse(localStorage.getItem('streakData') || '{"count": 0, "lastCompletionDate": null}');
  let currentFilter: FilterType = 'all';
  let currentProject: string = 'All Tasks';

  // Function with typed parameters and a 'void' return type (it doesn't return a value)
  const showToast = (message: string, type: ToastType = 'info'): void => {
      if (!toastContainer) return;
      const toast = document.createElement('div');
      let bgColor: string, icon: string;
      switch (type) {
          case 'success': bgColor = 'bg-green-500'; icon = '<i class="fa-solid fa-check-circle"></i>'; break;
          case 'error': bgColor = 'bg-red-500'; icon = '<i class="fa-solid fa-times-circle"></i>'; break;
          default: bgColor = 'bg-sky-500'; icon = '<i class="fa-solid fa-info-circle"></i>'; break;
      }
      toast.className = `flex items-center gap-3 text-white font-bold py-3 px-5 rounded-lg shadow-lg toast-in ${bgColor}`;
      toast.innerHTML = `${icon}<span>${message}</span>`;
      toastContainer.appendChild(toast);

      setTimeout(() => {
          toast.classList.remove('toast-in');
          toast.classList.add('toast-out');
          toast.addEventListener('animationend', () => toast.remove(), { once: true });
      }, 3000);
  };
  
  const saveData = (): void => {
      localStorage.setItem('tasks', JSON.stringify(tasks));
      localStorage.setItem('projects', JSON.stringify(projects));
      localStorage.setItem('streakData', JSON.stringify(streakData));
  };

  const renderApp = (): void => {
      renderProjects();
      renderTasks();
      updateFilterCounts(); 
  };
  
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        if (tasks.length === 0) {
            showToast('No tasks to export.', 'error');
            return;
        }
        const dataStr = JSON.stringify(tasks, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const date = new Date().toISOString().slice(0, 10);
        link.download = `tasks-${date}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('Tasks exported successfully!', 'success');
    });
  }

 const renderProjects = (): void => {
    if (!projectList) return;
    projectList.innerHTML = '';
    projects.forEach(project => {
        const isActive = project === currentProject;
        const activeClass = isActive ? 'bg-slate-700 text-sky-400' : 'hover:bg-slate-700';
        const projectElement = document.createElement('li');
        
        const buttonsHTML = project !== 'General' 
            ? `
            <div class="flex items-center gap-4">
                <button class="edit-project-btn text-slate-400 hover:text-cyan-400" data-project="${project}">
                    <i class="fa-solid fa-pencil fa-xs"></i>
                </button>
                <button class="delete-project-btn text-slate-400 hover:text-red-500" data-project="${project}">
                    <i class="fa-solid fa-trash fa-xs"></i>
                </button>
            </div>
            ` 
            : '';

        projectElement.innerHTML = `
            <div class="flex items-center justify-between w-full p-2 rounded-md transition-colors ${activeClass}">
                <a href="#" class="project-link flex-grow" data-project="${project}">
                    <span>${project}</span>
                </a>
                ${buttonsHTML}
            </div>
        `;
        projectList.appendChild(projectElement);
    });
};

const updateFilterCounts = (): void => {
    if (!filterLinks) return;

    const totalTasks = tasks.length;
    const pendingTasks = tasks.filter(task => !task.completed).length;
    const completedTasks = tasks.filter(task => task.completed).length;
    
    const today = new Date().toISOString().slice(0, 10);
    const todayTasks = tasks.filter(task => task.dueDate === today && !task.completed).length;

    // Helper function to safely update text content
    const updateCount = (filter: FilterType, count: number, name: string) => {
        const el = filterLinks.querySelector(`[data-filter="${filter}"] span`);
        if (el) el.textContent = `${name} (${count})`;
    };
    
    updateCount('all', totalTasks, 'All');
    updateCount('pending', pendingTasks, 'Pending');
    updateCount('completed', completedTasks, 'Completed');
    updateCount('today', todayTasks, 'Today');
};

  const renderTasks = (): void => {
      if (!taskList || !filterLinks) return;
      
      filterLinks.querySelectorAll('a').forEach(link => link.classList.remove('bg-slate-700', 'text-sky-400'));
      if (currentProject === 'All Tasks') {
          const activeFilterLink = filterLinks.querySelector(`[data-filter="${currentFilter}"]`);
          if (activeFilterLink) {
              activeFilterLink.classList.add('bg-slate-700', 'text-sky-400');
          }
      }
      
      taskList.innerHTML = '';
      let tasksToRender: Task[] = [...tasks];

      if (currentProject !== 'All Tasks') {
          tasksToRender = tasksToRender.filter(task => task.project === currentProject);
          if(currentViewTitle) currentViewTitle.textContent = currentProject;
      } else {
          const filterName = currentFilter.charAt(0).toUpperCase() + currentFilter.slice(1);
          if(currentViewTitle) currentViewTitle.textContent = `${filterName} Tasks`;
      }
      
      const today = new Date().toISOString().slice(0, 10);
      if (currentProject === 'All Tasks') {
          switch (currentFilter) {
              case 'today': tasksToRender = tasksToRender.filter(task => task.dueDate === today && !task.completed); break;
              case 'pending': tasksToRender = tasksToRender.filter(task => !task.completed); break;
              case 'completed': tasksToRender = tasksToRender.filter(task => task.completed); break;
          }
      }

      if (searchInput) {
          const searchQuery = searchInput.value.toLowerCase();
          if (searchQuery) {
              tasksToRender = tasksToRender.filter(task => task.text.toLowerCase().includes(searchQuery));
          }
      }

      if (tasksToRender.length === 0) {
          taskList.innerHTML = `<li class="text-slate-500 text-center p-4">No tasks here. Looks like a good time to relax!</li>`;
          return;
      }

      tasksToRender.forEach(task => {
          const taskElement = document.createElement('li');
          taskElement.className = 'task-item relative group bg-slate-800/60 border-y border-sky-900/50 p-3 transition-all duration-300 hover:border-sky-700/80 hover:bg-slate-800/90';
          taskElement.dataset.id = task.id.toString(); // dataset properties are always strings

          taskElement.innerHTML = `
            <div class="relative group font-fira transition-all duration-300 ease-out list-none ${task.completed ? 'opacity-50' : 'hover:-translate-y-1 hover:scale-[1.03]'}">
              <div class="relative flex items-center justify-between w-full p-4 bg-slate-800/50 backdrop-blur-md border border-slate-700 rounded-xl shadow-lg transition-all duration-300 group-hover:border-cyan-400/50 group-hover:shadow-cyan-500/40 ${task.completed ? 'bg-slate-900/70 line-through text-slate-500' : 'text-cyan-200'}">
                <div class="flex items-center gap-4 z-10 overflow-hidden">
                  <button class="complete-btn text-2xl transition-colors shrink-0 ${task.completed ? 'text-cyan-400' : 'text-slate-500 hover:text-cyan-300'}">
                    <i class="fa-solid ${task.completed ? 'fa-check-square' : 'fa-square'}"></i>
                  </button>
                  <span class="truncate text-sm sm:text-lg font-medium tracking-wide sm:tracking-wide">${task.text}</span>
                </div>
                <div class="flex items-center gap-2 sm:gap-4 z-10 overflow-hidden">
                  ${task.dueDate ? `
                   <span class="hidden sm:flex items-center text-xs px-3 py-1 rounded-full bg-gradient-to-r from-cyan-700 to-sky-700 text-white/90 shadow-md tracking-wider">
                     <i class="fa-regular fa-calendar-check mr-1"></i>${task.dueDate}
                   </span>` : ''}
                  <div class="flex items-center gap-3 text-lg">
                    <button class="edit-btn hover:text-emerald-400 transition-colors">
                      <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="delete-btn hover:text-red-500 transition-colors">
                      <i class="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>
                <div class="absolute top-0 left-0 h-full w-full pointer-events-none">
                  <div class="absolute -top-1 -left-1 w-5 h-5 border-t-2 border-l-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
                  <div class="absolute -top-1 -right-1 w-5 h-5 border-t-2 border-r-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
                  <div class="absolute -bottom-1 -left-1 w-5 h-5 border-b-2 border-l-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
                  <div class="absolute -bottom-1 -right-1 w-5 h-5 border-b-2 border-r-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
                </div>
              </div>
            </div>`;
          
          taskElement.classList.add('task-entering');
          taskList.appendChild(taskElement);
      });
  };
  
  const addTask = (text: string): void => {
      // Explicitly creating an object that matches the Task interface
      const newTask: Task = {
          id: Date.now(),
          text,
          completed: false,
          project: currentProject === 'All Tasks' || projects.length === 0 ? 'General' : currentProject,
          dueDate: null,
          notes: "",
          priority: "low",
          tags: []
      };
      tasks.push(newTask);
      saveData();
      renderApp();
      showToast('Task added successfully!', 'success');
  };

  const openEditModal = (task: Task): void => {
      if (!editModal) return;
      editModal.innerHTML = `
        <div class="bg-slate-800 rounded-xl shadow-2xl p-4 sm:p-6 w-full max-w-2xl border border-slate-700 mx-2 sm:mx-4">
            <h2 class="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">Edit Task</h2>
            <form id="edit-task-form">
                <input type="hidden" id="edit-task-id" value="${task.id}">
                <input type="text" id="edit-task-text" class="w-full bg-slate-700 p-2 sm:p-3 rounded-md mb-3 sm:mb-4 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-sky-500" value="${task.text}">
                <div class="mb-3 sm:mb-4">
                    <label class="block text-xs sm:text-sm font-medium text-slate-400 mb-1 sm:mb-2">Notes</label>
                    <textarea id="edit-task-notes" rows="4" class="w-full bg-slate-700 p-2 sm:p-3 rounded-md text-sm sm:text-base" placeholder="Add extra details...">${task.notes || ''}</textarea>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
                    <div>
                        <label class="block text-xs sm:text-sm font-medium text-slate-400 mb-1 sm:mb-2">Due Date</label>
                        <input type="date" id="edit-task-due-date" class="w-full bg-slate-700 p-2 sm:p-3 rounded-md text-sm sm:text-base" value="${task.dueDate || ''}">
                    </div>
                    <div>
                        <label class="block text-xs sm:text-sm font-medium text-slate-400 mb-1 sm:mb-2">Project</label>
                        <select id="edit-task-project" class="w-full bg-slate-700 p-2 sm:p-3 rounded-md text-sm sm:text-base">
                            ${projects.map(p => `<option value="${p}" ${p === task.project ? 'selected' : ''}>${p}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="flex flex-col sm:flex-row justify-end gap-2 sm:gap-4">
                    <button type="button" id="cancel-edit" class="bg-slate-600 hover:bg-slate-500 font-bold py-2 px-4 sm:px-5 rounded-lg text-sm sm:text-base">Cancel</button>
                    <button type="submit" class="bg-sky-600 hover:bg-sky-500 font-bold py-2 px-4 sm:px-5 rounded-lg text-sm sm:text-base">Save Changes</button>
                </div>
            </form>
        </div>`;

      editModal.classList.remove('hidden');
      document.getElementById('cancel-edit')?.addEventListener('click', () => editModal.classList.add('hidden'));
      document.getElementById('edit-task-form')?.addEventListener('submit', handleEditSubmit);
  };

  const handleEditSubmit = (e: SubmitEvent): void => {
      e.preventDefault();
      // Type casting the elements we get from the form
      const id = (document.getElementById('edit-task-id') as HTMLInputElement).value;
      const task = tasks.find(t => t.id == Number(id)); // Convert string ID from form to number for comparison
      if (task) {
          task.text = (document.getElementById('edit-task-text') as HTMLInputElement).value;
          task.notes = (document.getElementById('edit-task-notes') as HTMLTextAreaElement).value;
          task.dueDate = (document.getElementById('edit-task-due-date') as HTMLInputElement).value || null;
          task.project = (document.getElementById('edit-task-project') as HTMLSelectElement).value;
      }
      saveData();
      renderApp();
      if (editModal) editModal.classList.add('hidden');
      showToast('Task updated!', 'info');
  };

  if (taskForm) {
      // Typing the event object as a 'SubmitEvent'
      taskForm.addEventListener('submit', (e: SubmitEvent) => {
          e.preventDefault();
          if (taskInput) {
              const text = taskInput.value.trim();
              if (text) addTask(text);
              taskInput.value = '';
          }
          if (hologramContainer) {
              hologramContainer.style.animation = 'glitch-intense 0.4s steps(2, end)';
              setTimeout(() => {
                  if (hologramContainer) hologramContainer.style.animation = 'float 5s ease-in-out infinite';
              }, 400);
          }
      });
  }

  if (projectForm) {
      projectForm.addEventListener('submit', (e: SubmitEvent) => {
          e.preventDefault();
          if (projectInput) {
              const newProject = projectInput.value.trim();
              if (newProject && !projects.includes(newProject)) {
                  projects.push(newProject);
                  saveData();
                  renderProjects();
                  projectInput.value = '';
              }
          }
      });
  }
  
  if (taskList) {
      taskList.addEventListener('click', (e: MouseEvent) => {
          // Assert that the event target is an HTML Element to access '.closest()'
          const target = e.target as HTMLElement;
          const taskItem = target.closest('.task-item') as HTMLLIElement | null;
          if (!taskItem) return;

          const id = taskItem.dataset.id;
          if (!id) return;
          const task = tasks.find(t => t.id === Number(id)); // Use strict equality
          if (!task) return;

          const button = target.closest('button');
          if (!button) return;

          if (button.classList.contains('delete-btn')) {
              tasks = tasks.filter(t => t.id !== Number(id));
              saveData();
              taskItem.classList.add('task-deleting');
              taskItem.addEventListener('animationend', () => taskItem.remove(), { once: true });
              showToast('Task deleted', 'error');
              return;
          }

          if (button.classList.contains('complete-btn')) {
              task.completed = !task.completed;
              saveData();
              renderApp();
              showToast(`Task marked as ${task.completed ? 'completed' : 'incomplete'}`, 'info');
              return;
          }

          if (button.classList.contains('edit-btn')) {
              openEditModal(task);
              return;
          }
      });
  }

  if (projectList) {
    projectList.addEventListener('click', (e: MouseEvent) => {
        e.preventDefault();

        const target = e.target as HTMLElement;
        const clickable = target.closest('button, a');
        if (!clickable) return;

        if (clickable.classList.contains('project-link')) {
            currentProject = (clickable as HTMLElement).dataset.project || 'All Tasks';
            currentFilter = 'all';
            renderApp();
        }

        if (clickable.classList.contains('delete-project-btn')) {
            const projectToDelete = (clickable as HTMLElement).dataset.project;
            if (!projectToDelete) return;

            if (confirm(`Are you sure you want to delete the "${projectToDelete}" project?\n\nThis will also delete ALL tasks within it. This action cannot be undone.`)) {
                tasks = tasks.filter(task => task.project !== projectToDelete);
                projects = projects.filter(p => p !== projectToDelete);
                if (currentProject === projectToDelete) {
                    currentProject = 'All Tasks';
                }
                saveData();
                renderApp();
                showToast(`Project "${projectToDelete}" and all its tasks were deleted.`, 'error');
            }
        }

        if (clickable.classList.contains('edit-project-btn')) {
            const oldProjectName = (clickable as HTMLElement).dataset.project;
            if (!oldProjectName) return;

            const newProjectName = prompt('Enter the new name for the project:', oldProjectName);

            if (!newProjectName || newProjectName.trim() === '') {
                showToast('Project name cannot be empty.', 'error');
                return;
            }
            if (projects.includes(newProjectName.trim())) {
                showToast('A project with this name already exists.', 'error');
                return;
            }

            const newName = newProjectName.trim();
            const projectIndex = projects.findIndex(p => p === oldProjectName);
            if (projectIndex !== -1) {
                projects[projectIndex] = newName;
            }
            tasks.forEach(task => {
                if (task.project === oldProjectName) {
                    task.project = newName;
                }
            });
            if (currentProject === oldProjectName) {
                currentProject = newName;
            }
            saveData();
            renderApp();
            showToast(`Project renamed to "${newName}".`, 'info');
        }
    });
  }

  if (filterLinks) {
      filterLinks.addEventListener('click', (e: MouseEvent) => {
          e.preventDefault();
          const target = e.target as HTMLElement;
          const filterLink = target.closest('a');
          if (filterLink && filterLink.dataset.filter) {
              currentProject = 'All Tasks';
              currentFilter = filterLink.dataset.filter as FilterType;
              renderApp();
          }
      });
  }

  if (searchInput) {
      searchInput.addEventListener('input', renderApp);
  }
  
  // Voice Command Functionality
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition: any; // Using 'any' for SpeechRecognition to avoid complex non-standard types
  let isListening = false;
  
  if (SpeechRecognition && voiceCommandBtn) {
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
  
      recognition.onresult = (event: any) => {
          const speechResult = event.results[0][0].transcript;
          addTask(speechResult);
      };
  
      recognition.onerror = (event: any) => {
          let errorMessage = 'An error occurred during recognition.';
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
              errorMessage = 'Microphone permission was denied.';
          } else if (event.error === 'no-speech') {
              errorMessage = 'No speech was detected. Please try again.';
          }
          showToast(errorMessage, 'error');
      };
  
      recognition.onend = () => {
          isListening = false;
          const span = voiceCommandBtn.querySelector('span');
          if (span) span.textContent = 'VOICE COMMAND';
          voiceCommandBtn.classList.remove('bg-red-500', 'animate-pulse');
          voiceCommandBtn.classList.add('bg-sky-600');
          voiceCommandBtn.disabled = false;
      };
  
      const toggleVoiceRecognition = (): void => {
          if (isListening) {
              recognition.stop();
          } else {
              try {
                  recognition.start();
                  isListening = true;
                  const span = voiceCommandBtn.querySelector('span');
                  if (span) span.textContent = 'LISTENING...';
                  voiceCommandBtn.classList.remove('bg-sky-600');
                  voiceCommandBtn.classList.add('bg-red-500', 'animate-pulse');
                  voiceCommandBtn.disabled = false;
                  showToast('Listening for your command...', 'info');
              } catch (error) {
                  showToast('Could not start listening. Please wait a moment.', 'error');
                  isListening = false;
              }
          }
      };
      
      voiceCommandBtn.addEventListener('click', toggleVoiceRecognition);
  
  } else if (voiceCommandBtn) {
      voiceCommandBtn.disabled = true;
      const span = voiceCommandBtn.querySelector('span');
      if (span) span.textContent = 'NOT SUPPORTED';
      showToast('Speech recognition is not supported in your browser.', 'error');
  }
  
  renderApp();
});