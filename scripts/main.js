const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

class ToDoListData {

  static get allToDos() {
    const allToDos = game.users.reduce((accumulator, user) => {
      const userTodos = this.getToDosForUser(user.id);

      return {
        ...accumulator,
        ...userTodos
      }
    }, {});
    return allToDos;
  }

  static getToDosForUser(userId) {
    return game.users.get(userId)?.getFlag(ToDoListV2.ID, ToDoListV2.FLAGS.TODOS);
  }

  static createToDo(userId, toDoData) {
    const newToDo = {
      isDone: false,
      label: '',
      ...toDoData,
      id: foundry.utils.randomID(16),
      userId,
    } 

    const newToDos = {
      [newToDo.id]: newToDo
    }

    return game.users.get(userId)?.setFlag(ToDoListV2.ID, ToDoListV2.FLAGS.TODOS, newToDos);
  }

  static updateToDo(toDoId, updateData) {
    const relevantToDo = this.allToDos[toDoId];

    const update = {
      [toDoId]: updateData
    }

    return game.users.get(relevantToDo.userId)?.setFlag(ToDoListV2.ID, ToDoListV2.FLAGS.TODOS, update);
  }

  static deleteToDo(toDoId) {
    const relevantToDo = this.allToDos[toDoId];

    // Foundry specific syntax required to delete a key from a persisted object in the databas
    const keyDeletion = {
      [`-=${toDoId}`]: null
    }

    return game.users.get(relevantToDo.userId)?.setFlag(ToDoListV2.ID, ToDoListV2.FLAGS.TODOS, keyDeletion);
  }

  static deleteAll(){
    const userData = game.user;
    userData.unsetFlag(ToDoListV2.ID, ToDoListV2.FLAGS.TODOS)
  }

  static updateUserToDos(userId, updateData) {
    return game.users.get(userId)?.setFlag(ToDoListV2.ID, ToDoListV2.FLAGS.TODOS, updateData);
  }
}

class ToDoListV2 extends HandlebarsApplicationMixin(ApplicationV2){
  constructor(options){
    super(options);
    this.testTitle = "log todo";
    this.selectedTodo = null;
  }

  static ID = 'todo-list-v2';

  static FLAGS = {
    TODOS: 'todos'
  }

  static DEFAULT_OPTIONS = {
    tag: "form",
    form: {
      handler: ToDoListV2.updateTodo,
      submitOnChange: true,
      closeOnSubmit: false
    }, 
    actions: {
      deleteAll: ToDoListV2.deleteAll,
      getAll: ToDoListV2.getAllToDos,
      deleteOne: ToDoListV2.deleteTodo,
      createOne: ToDoListV2.createTodo,
      saveOne: ToDoListV2.formHandler,
    },      
  }

  static PARTS = {
    header: {
      template: `modules/${ToDoListV2.ID}/templates/todo-list.hbs`
    },
    list: {
      template: `modules/${ToDoListV2.ID}/templates/todo-form.hbs`
    }
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options); // Optional
    context.testTitle = this.testTitle;
    context.todos = ToDoListData.getToDosForUser(game.userId);
    return context;
  }

  static async updateTodo(event,form,formData) { /// everything work but update 
    const userId = game.userId;
    const expandedData = foundry.utils.expandObject(formData.object);
    const toDoId = event.target.parentElement.getAttribute('data-todo-id');

    this.selectedTodo = toDoId;

    await ToDoListData.updateUserToDos(userId,expandedData);
    this.render();
  }

  static async getAllToDos() {
    ToDoListData.allToDos
  }

  static async deleteAllToDos() {
    ToDoListData.deleteAll();
  }

  static async deleteTodo(event) {
    const target = event.target
    const toDoId = target.parentElement.getAttribute('data-todo-id');
    await ToDoListData.deleteToDo(toDoId);
    this.render();
  }

  static async createTodo() {
    const userId = game.userId;
    await ToDoListData.createToDo(userId);
    this.render();
  }

  static async deleteAll() {
    await ToDoListData.deleteAll();
    this.render();
  } 
}

Hooks.once("ready", () => {
  const todoListApp = new ToDoListV2().render(true);
});


