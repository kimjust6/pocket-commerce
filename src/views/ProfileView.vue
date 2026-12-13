<template>
  <AccountLayout
    title="Profile & Security"
    subtitle="Update your display name, avatar, username, and password."
    :breadcrumbs="[
      { label: 'Home', to: '/' },
      { label: 'My Account', to: '/account' },
      { label: 'Profile & Security' }
    ]"
  >
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-7">
        <ProfileDetailsForm />
      </div>
      <div class="lg:col-span-5">
        <PasswordChangeForm />
      </div>
    </div>
  </AccountLayout>
</template>

<script setup>
import AccountLayout from '../components/account/AccountLayout.vue'
import ProfileDetailsForm from '../components/profile/ProfileDetailsForm.vue'
import PasswordChangeForm from '../components/profile/PasswordChangeForm.vue'
</script>
