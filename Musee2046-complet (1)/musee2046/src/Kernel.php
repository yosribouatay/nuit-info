<?php

namespace App;

use Symfony\Bundle\FrameworkBundle\FrameworkBundle;
use Symfony\Bundle\FrameworkBundle\Kernel\MicroKernelTrait;
use Symfony\Bundle\TwigBundle\TwigBundle;
use Symfony\Component\DependencyInjection\Loader\Configurator\ContainerConfigurator;
use Symfony\Component\HttpKernel\Kernel as BaseKernel;
use Symfony\Component\Routing\Loader\Configurator\RoutingConfigurator;

class Kernel extends BaseKernel
{
    use MicroKernelTrait;

    public function registerBundles(): iterable
    {
        yield new FrameworkBundle();
        yield new TwigBundle();
    }

    protected function configureContainer(ContainerConfigurator $container): void
    {
        $framework = [
            'secret' => '%env(APP_SECRET)%',
            'http_method_override' => false,
            'handle_all_throwables' => true,
            'php_errors' => ['log' => true],
            'session' => ['cookie_secure' => 'auto', 'cookie_samesite' => 'lax'],
            'csrf_protection' => true,
        ];
        if ('test' === $this->environment) {
            $framework['test'] = true;
            $framework['session']['storage_factory_id'] = 'session.storage.factory.mock_file';
        }
        $container->extension('framework', $framework);
        $container->extension('twig', ['default_path' => '%kernel.project_dir%/templates']);

        $services = $container->services()->defaults()->autowire()->autoconfigure();
        $services->load('App\\', __DIR__.'/')->exclude([__DIR__.'/Kernel.php']);
        $services->set(Service\Musee::class)->arg('$fichier', '%kernel.project_dir%/data/musee.yaml');
    }

    protected function configureRoutes(RoutingConfigurator $routes): void
    {
        $routes->import(__DIR__.'/Controller/', 'attribute');
    }
}
