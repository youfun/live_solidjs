import { For } from "solid-js";
import { useLiveForm, LiveFormProvider, liveSubmit } from "live_solidjs";

// Register directive
const _ = liveSubmit;

export const FormExample = (props) => {
  const form = useLiveForm(() => props.form, {
    changeEvent: "validate",
    submitEvent: "submit",
  });

  return (
    <LiveFormProvider form={form}>
      <div class="container mx-auto p-4">
        <h1 class="text-3xl font-bold mb-6">Complex Form with Nested Arrays</h1>
        <div class="mb-4 p-2 bg-blue-100 rounded">
          <button 
            type="button"
            onClick={() => {
              console.log("Form state:", form);
              console.log("Form errors:", form.initialValues);
              const nameField = form.field("name");
              console.log("Name field:", nameField);
              console.log("Name errors:", nameField.errors());
              console.log("Name error message:", nameField.errorMessage());
            }}
            class="px-4 py-2 bg-blue-500 text-white rounded"
          >
            Debug: Log Form State
          </button>
        </div>
        <form class="space-y-8" use:liveSubmit={form}>
          {/* Project Details */}
          <fieldset class="border p-4 rounded-md">
            <legend class="text-xl font-semibold">Project Details</legend>
            <div class="space-y-4">
              <div>
                <label for="project_name" class="block text-sm font-medium text-gray-700">Project Name</label>
                <input
                  type="text"
                  {...form.field("name").inputAttrs()}
                  id="project_name"
                  class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <div class="text-red-500 text-sm mt-1">{form.field("name").errorMessage()}</div>
              </div>
              <div>
                <label for="project_description" class="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  id="project_description"
                  rows="3"
                  {...form.field("description").inputAttrs()}
                  class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                ></textarea>
                <div class="text-red-500 text-sm mt-1">{form.field("description").errorMessage()}</div>
              </div>
            </div>
          </fieldset>

          {/* Owner Details */}
          <fieldset class="border p-4 rounded-md">
            <legend class="text-xl font-semibold">Owner</legend>
            <div class="space-y-4">
              <div>
                <label for="owner_name" class="block text-sm font-medium text-gray-700">Owner Name</label>
                <input
                  type="text"
                  id="owner_name"
                  {...form.field("owner.name").inputAttrs()}
                  class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <div class="text-red-500 text-sm mt-1">{form.field("owner.name").errorMessage()}</div>
              </div>
              <div>
                <label for="owner_email" class="block text-sm font-medium text-gray-700">Owner Email</label>
                <input
                  type="email"
                  id="owner_email"
                  {...form.field("owner.email").inputAttrs()}
                  class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                <div class="text-red-500 text-sm mt-1">{form.field("owner.email").errorMessage()}</div>
              </div>
            </div>
          </fieldset>

          {/* Team Members */}
          <fieldset class="border p-4 rounded-md">
            <legend class="text-xl font-semibold">Team Members</legend>
            <div class="space-y-4">
              <For each={form.fieldArray("team_members").fields()}>
                {(memberField, index) => (
                  <div class="border p-2 rounded-md">
                    <h3 class="font-medium">Team Member {index() + 1}</h3>
                    <div>
                      <label for={`team_member_${index()}_name`} class="block text-sm font-medium text-gray-700">Name</label>
                      <input
                        type="text"
                        id={`team_member_${index()}_name`}
                        {...memberField.field("name").inputAttrs()}
                        class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      />
                      <div class="text-red-500 text-sm mt-1">{memberField.field("name").errorMessage()}</div>
                    </div>
                    <div>
                      <label for={`team_member_${index()}_email`} class="block text-sm font-medium text-gray-700">Email</label>
                      <input
                        type="email"
                        id={`team_member_${index()}_email`}
                        {...memberField.field("email").inputAttrs()}
                        class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      />
                      <div class="text-red-500 text-sm mt-1">{memberField.field("email").errorMessage()}</div>
                    </div>
                  </div>
                )}
              </For>
              <button
                type="button"
                onClick={() => form.fieldArray("team_members").add({ name: "", email: "" })}
                class="mt-2 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                Add Team Member
              </button>
            </div>
          </fieldset>
          
          <div>
            <button type="submit" class="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
              Submit
            </button>
          </div>
        </form>
      </div>
    </LiveFormProvider>
  );
};

export default FormExample;
