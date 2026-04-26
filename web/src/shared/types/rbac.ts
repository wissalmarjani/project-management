export enum Role { Admin='Admin', Manager='Manager', ChefProjet='ChefProjet', Collaborateur='Collaborateur', Externe='Externe' }
export type Permission = 'dashboard:view'|'projects:view'|'projects:create'|'tasks:view'|'tasks:update';
